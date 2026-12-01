import type { Provider } from './catalog';
import { AppError } from './security';
import { consumeSSE, consumeNDJSON } from './stream';
export type LLMMessage = { role: 'system' | 'user' | 'assistant'; content: string };
export type ProviderConfig = { provider: Provider; model: string; agentId?: string };
const defaults: Record<Provider, string> = {
  demo: 'local-demo',
  openai: 'gpt-4.1-mini',
  compatible: '',
  ollama: 'qwen2.5:7b',
  anthropic: 'claude-sonnet-4-5',
  gemini: 'gemini-2.5-flash',
  remote: 'remote-agent',
};
const envPrefixes: Record<Provider, string> = {
  demo: 'DEMO',
  openai: 'OPENAI',
  compatible: 'COMPATIBLE',
  ollama: 'OLLAMA',
  anthropic: 'ANTHROPIC',
  gemini: 'GEMINI',
  remote: 'REMOTE_AGENT',
};
export function modelFor(c: ProviderConfig) {
  return c.model || process.env[`${envPrefixes[c.provider]}_MODEL`] || defaults[c.provider];
}
export function configured(p: Provider) {
  if (p === 'demo') return true;
  if (p === 'ollama') return !!process.env.OLLAMA_BASE_URL;
  if (p === 'compatible')
    return !!process.env.COMPATIBLE_BASE_URL && !!process.env.COMPATIBLE_MODEL;
  if (p === 'remote') return !!process.env.REMOTE_AGENT_URL;
  return !!process.env[`${envPrefixes[p]}_API_KEY`];
}
function base(name: string, fallback: string) {
  const raw = process.env[name] || fallback;
  const u = new URL(raw);
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.search || u.hash)
    throw new AppError(`URL inválida em ${name}.`, 503);
  return raw.replace(/\/$/, '');
}
export async function complete(
  config: ProviderConfig,
  messages: LLMMessage[],
  signal: AbortSignal,
  onToken?: (t: string) => void,
): Promise<string> {
  if (!configured(config.provider))
    throw new AppError(`Provedor ${config.provider} não configurado no servidor.`, 503);
  const model = modelFor(config);
  if (!model) throw new AppError('Configure o nome do modelo.', 503);
  const bounded = AbortSignal.any([signal, AbortSignal.timeout(120000)]);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let url = '',
    payload: unknown,
    format: 'openai' | 'ollama' | 'anthropic' | 'gemini' | 'remote' = 'openai';
  const system = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n');
  const turns = messages.filter((m) => m.role !== 'system');
  switch (config.provider) {
    case 'openai':
    case 'compatible': {
      const p = config.provider === 'openai' ? 'OPENAI' : 'COMPATIBLE';
      const key = process.env[`${p}_API_KEY`];
      if (key) headers.Authorization = `Bearer ${key}`;
      url = base(`${p}_BASE_URL`, 'https://api.openai.com/v1') + '/chat/completions';
      payload = { model, messages, stream: true, max_completion_tokens: 4096 };
      break;
    }
    case 'ollama':
      url = base('OLLAMA_BASE_URL', 'http://127.0.0.1:11434') + '/api/chat';
      payload = { model, messages, stream: true, options: { num_predict: 4096 } };
      format = 'ollama';
      break;
    case 'anthropic':
      url = 'https://api.anthropic.com/v1/messages';
      headers['x-api-key'] = process.env.ANTHROPIC_API_KEY!;
      headers['anthropic-version'] = '2023-06-01';
      payload = { model, system, messages: turns, stream: true, max_tokens: 4096 };
      format = 'anthropic';
      break;
    case 'gemini':
      url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
      headers['x-goog-api-key'] = process.env.GEMINI_API_KEY!;
      payload = {
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: { maxOutputTokens: 4096 },
      };
      format = 'gemini';
      break;
    case 'remote':
      url = base('REMOTE_AGENT_URL', '');
      if (process.env.REMOTE_AGENT_TOKEN)
        headers.Authorization = `Bearer ${process.env.REMOTE_AGENT_TOKEN}`;
      payload = { agentId: config.agentId, model, messages };
      format = 'remote';
      break;
    default:
      throw new AppError('Demonstração não usa provedor externo.');
  }
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: bounded,
      redirect: 'error',
    });
  } catch (e) {
    if (bounded.aborted) throw bounded.reason;
    throw new AppError(
      `Não foi possível conectar a ${config.provider}. Verifique o endereço e a rede.`,
      502,
    );
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new AppError(
      `${config.provider}: HTTP ${response.status}. ${response.status === 401 ? 'Confira a chave do servidor.' : response.status === 429 ? 'Limite ou saldo do provedor atingido.' : 'Confira o modelo e a disponibilidade do serviço.'}`,
      502,
    );
  }
  if (!response.body) throw new AppError('Provedor retornou uma resposta vazia.', 502);
  let output = '';
  const emit = (s: unknown) => {
    if (typeof s === 'string' && s) {
      output += s;
      if (output.length > 100000) throw new AppError('Resposta excedeu o limite de tamanho.', 502);
      onToken?.(s);
    }
  };
  if (format === 'remote') {
    const data = await response.json();
    emit(data.content);
  } else {
    const read = (s: string) => {
      if (s === '[DONE]') return;
      let d;
      try {
        d = JSON.parse(s);
      } catch {
        throw new AppError('Provedor enviou um evento inválido.', 502);
      }
      if (d.error || d.type === 'error')
        throw new AppError('O provedor interrompeu a geração.', 502);
      if (format === 'ollama') emit(d.message?.content);
      else if (format === 'anthropic') {
        if (d.type === 'content_block_delta') emit(d.delta?.text);
      } else if (format === 'gemini') {
        if (d.promptFeedback?.blockReason)
          throw new AppError('O provedor bloqueou este pedido.', 422);
        for (const p of d.candidates?.[0]?.content?.parts || []) if (!p.thought) emit(p.text);
      } else emit(d.choices?.[0]?.delta?.content);
    };
    if (format === 'ollama') await consumeNDJSON(response.body, read, bounded);
    else await consumeSSE(response.body, read, bounded);
  }
  if (!output.trim())
    throw new AppError(
      'O modelo não retornou texto. Confira a compatibilidade e o limite de saída.',
      502,
    );
  return output;
}
