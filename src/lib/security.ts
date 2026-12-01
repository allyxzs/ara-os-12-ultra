import { timingSafeEqual } from 'node:crypto';
export class AppError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function publicError(error: unknown) {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError'))
    return 'Execução interrompida ou tempo limite excedido.';
  return 'Não foi possível concluir a operação. Verifique o provedor e tente novamente.';
}
export function authorize(req: Request, live: boolean) {
  const origin = req.headers.get('origin');
  const requestURL = new URL(req.url);
  const expected =
    process.env.ARA_PUBLIC_ORIGIN ||
    `${requestURL.protocol}//${req.headers.get('host') || requestURL.host}`;
  if (origin && origin !== expected) throw new AppError('Origem não permitida.', 403);
  if (!live) return;
  const token = process.env.ARA_ACCESS_TOKEN;
  if (!token && process.env.NODE_ENV === 'production')
    throw new AppError(
      'Configure ARA_ACCESS_TOKEN no servidor para habilitar provedores reais.',
      503,
    );
  if (token) {
    const input = Buffer.from((req.headers.get('authorization') || '').replace(/^Bearer /, ''));
    const secret = Buffer.from(token);
    if (input.length !== secret.length || !timingSafeEqual(input, secret))
      throw new AppError('Informe o token de acesso em Conexões.', 401);
  }
}
const active = new Set<string>();
let windows: number[] = [];
export function acquire(id: string, now = Date.now()) {
  // Single-user workspace, process-local budget: no trust in client IP headers.
  windows = windows.filter((t) => now - t < 60000);
  if (active.size >= 3)
    throw new AppError('Há três operações em andamento. Aguarde uma terminar.', 429);
  if (windows.length >= 20)
    throw new AppError('Limite de 20 operações por minuto. Aguarde um instante.', 429);
  active.add(id);
  windows.push(now);
  return () => {
    active.delete(id);
  };
}
export async function readJSON(req: Request, max = 600_000): Promise<unknown> {
  if (!req.headers.get('content-type')?.includes('application/json'))
    throw new AppError('Use application/json.', 415);
  if (Number(req.headers.get('content-length') || 0) > max)
    throw new AppError('Conteúdo muito grande.', 413);
  const reader = req.body?.getReader();
  if (!reader) throw new AppError('Corpo vazio.');
  const decoder = new TextDecoder();
  let size = 0,
    text = '';
  try {
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      size += r.value.byteLength;
      if (size > max) {
        await reader.cancel();
        throw new AppError('Conteúdo muito grande.', 413);
      }
      text += decoder.decode(r.value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text);
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw new AppError('JSON inválido.');
  } finally {
    reader.releaseLock();
  }
}
