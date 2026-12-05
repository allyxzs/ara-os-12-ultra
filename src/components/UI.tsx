'use client';
import { useEffect, useRef } from 'react';
import { X, ArrowUpRight, CheckCircle2, Circle, Loader2, AlertCircle, Ban } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Agent } from '@/lib/catalog';
import type { Run, Step } from '@/lib/schema';
export function AgentIcon({ agent, size = 38 }: { agent: Agent; size?: number }) {
  return (
    <span
      className="agent-icon"
      style={
        {
          '--agent-color': `var(--agent-${agent.id}, ${agent.color})`,
          fontSize: /^ara\d+$/.test(agent.id) ? Math.max(9, size / 3.4) : undefined,
          width: size,
          height: size,
        } as React.CSSProperties
      }
    >
      {/^ara\d+$/.test(agent.id) ? agent.id.slice(3) : agent.name.slice(0, 2)}
    </span>
  );
}
export function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
              <ArrowUpRight size={12} />
            </a>
          ),
          img: ({ alt }) => <span>[Imagem externa: {alt || 'não carregada'}]</span>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.focus();
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key === 'Tab' && el) {
        const targets = Array.from(
          el.querySelectorAll<HTMLElement>(
            'button:not([disabled]),input,select,textarea,a[href],[tabindex="0"]',
          ),
        );
        if (!targets.length) {
          e.preventDefault();
          return;
        }
        const first = targets[0],
          last = targets.at(-1);
        if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handle);
    return () => {
      document.removeEventListener('keydown', handle);
      before?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${wide ? 'wide' : ''}`}
      >
        <div className="section-head">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function StatusIcon({ status }: { status: Step['status'] | Run['status'] }) {
  return status === 'running' ? (
    <Loader2 size={15} className="spin" />
  ) : status === 'complete' ? (
    <CheckCircle2 size={15} />
  ) : status === 'error' ? (
    <AlertCircle size={15} />
  ) : status === 'cancelled' ? (
    <Ban size={15} />
  ) : (
    <Circle size={15} />
  );
}
export const statusLabel = {
  waiting: 'Na fila',
  running: 'Executando',
  complete: 'Concluído',
  error: 'Falhou',
  cancelled: 'Interrompido',
};
export function RunTimeline({ run, agents }: { run: Run; agents: Agent[] }) {
  return (
    <div className="timeline">
      <div className="section-head">
        <span className="eyebrow">TRILHA DE EXECUÇÃO</span>
        <span className={`pill ${run.demo ? '' : 'green'}`}>{run.demo ? 'Demo' : 'Conectado'}</span>
      </div>
      {run.steps.map((step) => {
        const a = agents.find((a) => a.id === step.agentId);
        return (
          <details key={step.id} className={`step ${step.status}`} open={step.status === 'running'}>
            <summary>
              <span className="step-line">
                <StatusIcon status={step.status} />
              </span>
              <span>
                <strong>{a?.name || step.agentId}</strong>
                <small>
                  {a?.role} · {statusLabel[step.status]}
                </small>
              </span>
              {step.durationMs !== undefined && <em>{(step.durationMs / 1000).toFixed(1)}s</em>}
            </summary>
            <div className="step-output">
              <small>
                {step.provider} {step.model ? `/ ${step.model}` : ''}
              </small>
              {step.error ? (
                <p className="error-text">{step.error}</p>
              ) : step.output ? (
                <Markdown text={step.output} />
              ) : (
                <p className="muted">Aguardando a entrega deste agente…</p>
              )}
            </div>
          </details>
        );
      })}
      {run.memoryIds.length > 0 && (
        <p className="muted small">{run.memoryIds.length} notas de memória incluídas.</p>
      )}
      <div className="timeline-foot">
        <StatusIcon status={run.status} />
        <span>{statusLabel[run.status]}</span>
        {run.durationMs !== undefined && <span>{(run.durationMs / 1000).toFixed(1)} s</span>}
      </div>
      {run.error && <p className="error-text small">{run.error}</p>}
    </div>
  );
}
