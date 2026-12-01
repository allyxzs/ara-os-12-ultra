'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Cable,
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { PROVIDER_NAMES, type Provider } from '@/lib/catalog';
import { download, migrateLegacy, parseWorkspace, type Workspace } from '@/lib/storage';
import type { Notify, Update } from './Workspace';
import { Modal } from './UI';
type Status = {
  providers: { id: Provider; configured: boolean; model: string }[];
  images: { configured: boolean; model: string };
  protected: boolean;
  production: boolean;
};
const hints: Record<Provider, string> = {
  demo: 'Respostas predefinidas para explorar os fluxos. Sem inferência de IA.',
  openai: 'OPENAI_API_KEY · OPENAI_MODEL',
  compatible: 'COMPATIBLE_BASE_URL · COMPATIBLE_MODEL · COMPATIBLE_API_KEY (opcional)',
  ollama: 'OLLAMA_BASE_URL · OLLAMA_MODEL',
  anthropic: 'ANTHROPIC_API_KEY · ANTHROPIC_MODEL',
  gemini: 'GEMINI_API_KEY · GEMINI_MODEL',
  remote: 'REMOTE_AGENT_URL · REMOTE_AGENT_TOKEN. Protocolo em docs/REMOTE_AGENTS.md.',
};
export default function Connections({
  w,
  update,
  token,
  setToken,
  notify,
  busy,
}: {
  w: Workspace;
  update: Update;
  token: string;
  setToken: (s: string) => void;
  notify: Notify;
  busy: boolean;
}) {
  const [status, setStatus] = useState<Status | null>(null),
    [loading, setLoading] = useState<Provider | null>(null),
    [tests, setTests] = useState<Record<string, { ok: boolean; text: string }>>({}),
    [pending, setPending] = useState<Workspace | null>(null),
    [loadError, setLoadError] = useState('');
  const file = useRef<HTMLInputElement>(null),
    testController = useRef<AbortController | null>(null);
  const refresh = () => {
    setLoadError('');
    fetch('/api/connections')
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setStatus)
      .catch(() => setLoadError('Não foi possível consultar o servidor.'));
  };
  useEffect(() => {
    refresh();
    return () => testController.current?.abort();
  }, []);
  async function test(provider: Provider) {
    setLoading(provider);
    const c = new AbortController();
    testController.current = c;
    try {
      const r = await fetch('/api/connections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ provider, model: w.provider === provider ? w.model : '' }),
        signal: c.signal,
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setTests((t) => ({
        ...t,
        [provider]: { ok: true, text: `Respondeu em ${d.latencyMs} ms · ${d.model}` },
      }));
    } catch (e) {
      if (!c.signal.aborted)
        setTests((t) => ({
          ...t,
          [provider]: { ok: false, text: e instanceof Error ? e.message : 'Falha na conexão.' },
        }));
    } finally {
      setLoading(null);
      testController.current = null;
    }
  }
  async function importBackup(f?: File) {
    if (!f) return;
    if (f.size > 12_000_000) {
      notify('Backup excede 12 MB.');
      return;
    }
    try {
      const raw = JSON.parse(await f.text());
      setPending(raw.version === 1 ? parseWorkspace(raw) : migrateLegacy(raw));
    } catch {
      notify('Backup inválido. Use JSON ULTRA ou um export compatível da edição 12+ v3.');
    }
  }
  function migrateBrowser() {
    try {
      const raw = localStorage.getItem('ara-os-12-plus-v3-storage');
      if (!raw) {
        notify(
          'Nenhum dado da edição anterior encontrado neste endereço. Importe um JSON se estiver em outro navegador.',
        );
        return;
      }
      setPending(migrateLegacy(JSON.parse(raw)));
    } catch {
      notify('Os dados antigos não puderam ser importados. O original foi preservado.');
    }
  }
  return (
    <div className="page-enter">
      <div className="page-heading heading-actions">
        <div>
          <span className="eyebrow">CONECTE SUAS INTELIGÊNCIAS</span>
          <h1>Seu workspace. Seus modelos.</h1>
          <p>Combine serviços de IA e modelos locais, com credenciais mantidas no servidor.</p>
        </div>
        <button className="secondary" onClick={refresh}>
          <RefreshCw size={15} />
          Atualizar status
        </button>
      </div>
      {loadError && <div className="error-box">{loadError}</div>}
      <div className="settings-grid">
        <section className="panel">
          <h2>
            <KeyRound size={19} />
            Acesso ao workspace
          </h2>
          <p className="muted">
            Informe o token definido em <code>ARA_ACCESS_TOKEN</code>. Ele fica somente na memória
            desta aba e não entra no backup.
          </p>
          <label className="field">
            Token de acesso
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoComplete="off"
              placeholder="Token do seu servidor"
            />
          </label>
          <p className="small muted">
            {status?.protected
              ? 'O servidor está protegido por token.'
              : status?.production
                ? 'Configure o token no servidor para liberar chamadas reais em produção.'
                : 'Desenvolvimento local: token opcional.'}
          </p>
        </section>
        <section className="panel">
          <h2>
            <Cable size={19} />
            Preferências de execução
          </h2>
          <label className="field">
            Provedor padrão
            <select
              value={w.provider}
              onChange={(e) =>
                update((w) => ({ ...w, provider: e.target.value as Provider, model: '' }))
              }
            >
              {Object.entries(PROVIDER_NAMES).map(([id, label]) => (
                <option value={id} key={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Modelo para esta conversa
            <input
              value={w.model}
              onChange={(e) => update((w) => ({ ...w, model: e.target.value }))}
              maxLength={160}
              placeholder={
                status?.providers.find((p) => p.id === w.provider)?.model || 'Padrão do servidor'
              }
            />
          </label>
          <p className="small muted">
            Modelos específicos por agente podem ser definidos no Ecossistema.
          </p>
        </section>
      </div>
      <div className="section-head provider-heading">
        <div>
          <h2>Provedores de inteligência</h2>
          <p>
            Configurado indica variáveis presentes. “Testar” faz uma chamada real curta e pode
            consumir créditos.
          </p>
        </div>
      </div>
      <div className="provider-grid">
        {(
          status?.providers ||
          Object.keys(PROVIDER_NAMES).map((id) => ({
            id: id as Provider,
            configured: false,
            model: '',
          }))
        ).map((p) => (
          <article className="panel provider-card" key={p.id}>
            <div className="section-head">
              <span className="provider-logo">
                {
                  {
                    demo: 'A',
                    openai: 'O',
                    compatible: '↔',
                    ollama: '◉',
                    anthropic: 'A',
                    gemini: '✦',
                    remote: '↗',
                  }[p.id]
                }
              </span>
              <span className={`pill ${p.configured ? 'green' : ''}`}>
                {!status ? 'Consultando…' : p.configured ? 'Configurado' : 'Não configurado'}
              </span>
            </div>
            <h3>{PROVIDER_NAMES[p.id]}</h3>
            <code>{p.model || 'Defina o modelo no servidor'}</code>
            <p className="provider-hint">{hints[p.id]}</p>
            {tests[p.id] && (
              <p className={`test-result ${tests[p.id].ok ? 'success' : 'error-text'}`}>
                {tests[p.id].ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                <span>{tests[p.id].text}</span>
              </p>
            )}
            <div className="section-head">
              <button
                className="text-button"
                disabled={!status || !p.configured || !!loading}
                onClick={() => void test(p.id)}
              >
                {loading === p.id ? <Loader2 className="spin" size={14} /> : <Cable size={14} />}
                Testar conexão
              </button>
              <button
                className="secondary small-button"
                onClick={() => {
                  update((w) => ({ ...w, provider: p.id, model: '' }));
                  notify(`${PROVIDER_NAMES[p.id]} selecionado.`);
                }}
                disabled={w.provider === p.id}
              >
                {w.provider === p.id ? 'Selecionado' : 'Usar'}
              </button>
            </div>
          </article>
        ))}
      </div>
      <section className="panel image-connection">
        <div>
          <h2>Image Studio · OpenAI</h2>
          <p className="muted">
            Configure <code>IMAGE_API_KEY</code> ou reutilize <code>OPENAI_API_KEY</code>. Modelo:{' '}
            <code>{status?.images.model || 'gpt-image-1.5'}</code>.
          </p>
          <p className="small muted">
            O servidor usa o endpoint de geração de imagens da OpenAI; <code>IMAGE_MODEL</code>{' '}
            permite trocar por outro modelo compatível com os parâmetros documentados.
          </p>
        </div>
        <span className={`pill ${status?.images.configured ? 'green' : ''}`}>
          {status?.images.configured ? 'Chave configurada' : 'Sem chave'}
        </span>
      </section>
      <section className="panel backup-panel">
        <div>
          <h2>
            <ShieldCheck size={20} />
            Seus dados, com você
          </h2>
          <p className="muted">
            Exporte conversas, notas, execuções e agentes. Imagens ficam na galeria e devem ser
            baixadas em PNG. O token nunca é exportado.
          </p>
          <p className="small muted">
            O backup pode conter informações pessoais dos seus pedidos e notas.
          </p>
        </div>
        <div className="row wrap">
          <button
            className="secondary"
            onClick={() =>
              download('ara-ultra-backup.json', JSON.stringify(w, null, 2), 'application/json')
            }
          >
            <Download size={15} />
            Exportar backup
          </button>
          <button className="secondary" disabled={busy} onClick={() => file.current?.click()}>
            <Upload size={15} />
            Importar backup
          </button>
          <button className="secondary" disabled={busy} onClick={migrateBrowser}>
            Migrar edição 12+ v3
          </button>
          <input
            type="file"
            accept="application/json,.json"
            ref={file}
            hidden
            aria-label="Importar backup"
            onChange={(e) => {
              void importBackup(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </section>
      <div className="panel info-panel">
        <ShieldCheck size={20} />
        <p>
          Este é um workspace pessoal. Armazenamento e limites são locais; não há contas
          multiusuário. As configurações de servidor estão descritas no README e no arquivo
          .env.example. Reinicie o servidor após alterá-las.
        </p>
      </div>
      {pending && (
        <Modal title="Restaurar este workspace?" onClose={() => setPending(null)}>
          <p>
            O backup contém <strong>{pending.sessions.length} conversas</strong>,{' '}
            <strong>{pending.memories.length} notas</strong> e{' '}
            <strong>{pending.customAgents.length} agentes personalizados</strong>.
          </p>
          <p>
            Isso substitui os dados de texto atuais. A galeria permanece intacta. Exporte o
            workspace atual antes de continuar.
          </p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setPending(null)}>
              Cancelar
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                update(() => pending);
                setPending(null);
                notify('Workspace restaurado.');
              }}
            >
              Restaurar backup
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
