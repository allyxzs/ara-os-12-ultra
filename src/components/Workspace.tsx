'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  Bell,
  Boxes,
  Check,
  ChevronDown,
  Command,
  Copy,
  Download,
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  Network,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Workflow,
  X,
  Zap,
  BrainCircuit,
  ArrowRight,
  BookOpen,
  Cable,
  History,
  Paperclip,
  Palette,
} from 'lucide-react';
import { AGENTS, PROVIDER_NAMES, WORKFLOWS, type Agent, type Provider } from '@/lib/catalog';
import { consumeSSE } from '@/lib/stream';
import { recall } from '@/lib/memory';
import {
  download,
  emptyWorkspace,
  loadWorkspace,
  saveWorkspace,
  type Workspace as WorkspaceData,
} from '@/lib/storage';
import type { Run, RunEvent, Session } from '@/lib/schema';
import { AgentIcon, Markdown, Modal, RunTimeline, StatusIcon, statusLabel } from './UI';
import Appearance from './Appearance';
import { applyAppearance, nextTheme } from '@/lib/appearance';
import Team from './Team';
import Studio from './Studio';
import Memory from './Memory';
import Connections from './Connections';
type View = 'home' | 'chat' | 'team' | 'studio' | 'memory' | 'runs' | 'connections' | 'appearance';
const nav: [View, string, typeof LayoutDashboard][] = [
  ['home', 'Visão geral', LayoutDashboard],
  ['chat', 'Conversas', MessageSquare],
  ['team', 'Ecossistema', Network],
  ['studio', 'Image Studio', ImageIcon],
  ['memory', 'Memória', BookOpen],
  ['runs', 'Execuções', History],
  ['appearance', 'Aparência', Palette],
];
const titles: Record<View, string> = {
  appearance: 'Aparência & cores',
  home: 'Visão geral',
  chat: 'Conversas',
  team: 'Ecossistema de agentes',
  studio: 'Image Studio',
  memory: 'Memória & contexto',
  runs: 'Histórico de execuções',
  connections: 'Conexões & preferências',
};
export type Update = (fn: (state: WorkspaceData) => WorkspaceData) => void;
export type Notify = (message: string) => void;
export default function Workspace() {
  const [w, setW] = useState<WorkspaceData>(emptyWorkspace),
    [ready, setReady] = useState(false),
    [view, setView] = useState<View>('home');
  const [prompt, setPrompt] = useState(''),
    [mode, setMode] = useState<'team' | 'chat'>('team'),
    [selected, setSelected] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [token, setToken] = useState('');
  const [toast, setToast] = useState(''),
    [mobile, setMobile] = useState(false),
    [palette, setPalette] = useState(false),
    [query, setQuery] = useState(''),
    [activeRun, setActiveRun] = useState<string>(''),
    [confirm, setConfirm] = useState<string>('');
  const abortRef = useRef<AbortController | null>(null),
    toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null),
    composer = useRef<HTMLTextAreaElement>(null),
    bottom = useRef<HTMLDivElement>(null),
    busyRef = useRef(false);
  const notify: Notify = useCallback((s) => {
    setToast(s);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 5500);
  }, []);
  const update: Update = useCallback((fn) => setW((s) => fn(s)), []);
  useEffect(() => {
    try {
      setW(loadWorkspace());
    } catch {
      notify(
        'Não foi possível ler os dados locais. Use um backup para restaurar; os dados antigos não foram apagados.',
      );
    }
    setReady(true);
    return () => {
      abortRef.current?.abort();
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [notify]);
  const persistenceFailed = useRef(false),
    initialLoad = useRef(true);
  useEffect(() => {
    applyAppearance(document.documentElement, w.theme, w.appearance);
    if (ready) {
      if (initialLoad.current) {
        initialLoad.current = false;
        return;
      }
      const timer = setTimeout(() => {
        try {
          saveWorkspace(w);
          persistenceFailed.current = false;
        } catch {
          if (!persistenceFailed.current)
            notify('Armazenamento local cheio ou indisponível. Exporte um backup em Conexões.');
          persistenceFailed.current = true;
        }
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [w, ready, notify]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((x) => !x);
      }
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);
  useEffect(() => {
    if (busy) bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [w.sessions, busy]);
  const agents = [...AGENTS, ...w.customAgents],
    session = w.sessions.find((s) => s.id === w.activeId),
    run = w.runs.find((r) => r.id === activeRun) || w.runs[0];
  const navigate = (v: View) => {
    setView(v);
    setMobile(false);
    setPalette(false);
  };
  const newSession = () => {
    if (busyRef.current) return;
    const s: Session = {
      id: crypto.randomUUID(),
      title: 'Nova conversa',
      messages: [],
      createdAt: new Date().toISOString(),
    };
    update((w) => ({ ...w, sessions: [s, ...w.sessions].slice(0, 50), activeId: s.id }));
    setActiveRun('');
    setPrompt('');
    navigate('chat');
  };
  const prepare = (text: string, ids: readonly string[] = []) => {
    setPrompt(text);
    setSelected([...ids]);
    navigate('chat');
    setTimeout(() => composer.current?.focus(), 50);
  };
  const updateRun = (id: string, fn: (r: Run) => Run) =>
    update((w) => ({ ...w, runs: w.runs.map((r) => (r.id === id ? fn(r) : r)) }));
  async function send() {
    if (busyRef.current || !prompt.trim() || prompt.length > 20000) return;
    if ((session?.messages.length || 0) >= 198) {
      notify('Esta conversa atingiu 200 mensagens. Abra uma nova conversa.');
      return;
    }
    busyRef.current = true;
    setBusy(true);
    navigate('chat');
    const text = prompt.trim();
    setPrompt('');
    const controller = new AbortController();
    abortRef.current = controller;
    const sid = session?.id || crypto.randomUUID(),
      aid = crypto.randomUUID(),
      rid = crypto.randomUUID(),
      now = new Date().toISOString();
    const userMessage = {
      id: crypto.randomUUID(),
      role: 'user' as const,
      content: text,
      createdAt: now,
    };
    const responseMessage = {
      id: aid,
      role: 'assistant' as const,
      content: '',
      createdAt: now,
      runId: rid,
    };
    update((w) => ({
      ...w,
      activeId: sid,
      sessions: session
        ? w.sessions.map((s) =>
            s.id === sid
              ? {
                  ...s,
                  title: s.messages.length ? s.title : text.slice(0, 70),
                  messages: [...s.messages, userMessage, responseMessage],
                }
              : s,
          )
        : [
            {
              id: sid,
              title: text.slice(0, 70),
              createdAt: now,
              messages: [userMessage, responseMessage],
            },
            ...w.sessions,
          ].slice(0, 50),
      runs: [
        {
          id: rid,
          prompt: text,
          status: 'running' as const,
          startedAt: now,
          steps: [],
          memoryIds: [],
          demo: w.provider === 'demo',
        },
        ...w.runs,
      ].slice(0, 30),
    }));
    setActiveRun(rid);
    let completed = false;
    try {
      const res = await fetch('/api/runs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: text,
          history: (session?.messages || [])
            .filter((m) => m.content)
            .slice(-16)
            .map((m) => ({ role: m.role, content: m.content })),
          provider: w.provider,
          model: w.model,
          mode,
          selected,
          assignments: w.assignments,
          customAgents: w.customAgents,
          memories: w.useMemory ? recall(text, w.memories) : [],
          useMemory: w.useMemory,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      if (!res.body) throw new Error('Resposta vazia do servidor.');
      await consumeSSE(
        res.body,
        (data) => {
          const event = JSON.parse(data) as RunEvent;
          if (event.type === 'start')
            updateRun(rid, (r) => ({ ...r, steps: event.steps, memoryIds: event.memoryIds }));
          else if (event.type === 'step')
            updateRun(rid, (r) => ({
              ...r,
              steps: r.steps.map((s) => (s.id === event.step.id ? event.step : s)),
            }));
          else if (event.type === 'token')
            update((w) => ({
              ...w,
              sessions: w.sessions.map((s) =>
                s.id === sid
                  ? {
                      ...s,
                      messages: s.messages.map((m) =>
                        m.id === aid ? { ...m, content: m.content + event.token } : m,
                      ),
                    }
                  : s,
              ),
            }));
          else if (event.type === 'complete') {
            completed = true;
            updateRun(rid, (r) => ({ ...r, status: 'complete', durationMs: event.durationMs }));
          } else if (event.type === 'error') {
            throw new Error(event.error);
          }
        },
        controller.signal,
      );
      if (!completed) throw new Error('A conexão foi encerrada antes da conclusão.');
    } catch (error) {
      const cancelled = controller.signal.aborted;
      const message = cancelled
        ? 'Execução interrompida. As entregas concluídas foram preservadas.'
        : error instanceof Error
          ? error.message
          : 'Falha na execução.';
      updateRun(rid, (r) => ({
        ...r,
        status: cancelled ? 'cancelled' : 'error',
        error: message,
        steps: r.steps.map((s) =>
          s.status === 'running' || s.status === 'waiting' ? { ...s, status: 'cancelled' } : s,
        ),
      }));
      notify(message);
    } finally {
      busyRef.current = false;
      setBusy(false);
      abortRef.current = null;
    }
  }
  async function attach(file?: File) {
    if (!file) return;
    if (file.size > 20000) {
      notify('Use um arquivo de texto com até 20 KB.');
      return;
    }
    const text = await file.text();
    setPrompt((p) => (p + '\n\nArquivo: ' + file.name + '\n' + text).slice(0, 20000));
    notify('Texto anexado ao próximo pedido.');
  }
  const composerUI = (
    <div className="composer-wrap">
      <div className="composer">
        <textarea
          ref={composer}
          aria-label="Mensagem para a equipe"
          placeholder={
            mode === 'team'
              ? 'O que vamos criar juntos? Descreva seu objetivo…'
              : 'Converse com Cortex…'
          }
          value={prompt}
          maxLength={20000}
          rows={3}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <div className="composer-tools">
          <div className="row">
            <label className="icon-button" title="Anexar texto">
              <Paperclip size={17} />
              <input
                type="file"
                hidden
                accept=".txt,.md,.csv,.json,.ts,.js,.py,.html,.css"
                aria-label="Anexar arquivo de texto"
                onChange={(e) => {
                  void attach(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              className={`mode-button ${mode === 'team' ? 'active' : ''}`}
              onClick={() => setMode((m) => (m === 'team' ? 'chat' : 'team'))}
            >
              <Network size={15} />
              {mode === 'team' ? 'Equipe' : 'Direto'}
              <ChevronDown size={12} />
            </button>
            <span className="composer-divider" />
            <select
              aria-label="Provedor da conversa"
              value={w.provider}
              onChange={(e) =>
                update((w) => ({ ...w, provider: e.target.value as Provider, model: '' }))
              }
            >
              {Object.entries(PROVIDER_NAMES).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          {busy ? (
            <button
              className="send-button stop"
              aria-label="Interromper execução"
              onClick={() => abortRef.current?.abort()}
            >
              <Square size={18} />
            </button>
          ) : (
            <button
              className="send-button"
              aria-label="Enviar mensagem"
              disabled={!prompt.trim() || !ready}
              onClick={() => void send()}
            >
              <ArrowUp size={21} />
            </button>
          )}
        </div>
      </div>
      <div className="composer-caption">
        <span>
          <span className={`dot ${w.provider === 'demo' ? 'demo' : ''}`} />
          {w.provider === 'demo'
            ? 'Demonstração · sem chamadas de IA'
            : `${PROVIDER_NAMES[w.provider]} · ${mode === 'team' ? 'até 6 chamadas por execução' : '1 chamada por mensagem'}`}
        </span>
        <span>
          Enter para enviar <span className="hide-small">· Shift + Enter para nova linha</span>
        </span>
      </div>
      {selected.length > 0 && (
        <div className="selected-chips">
          {selected.map((id) => (
            <button key={id} onClick={() => setSelected((s) => s.filter((x) => x !== id))}>
              {agents.find((a) => a.id === id)?.name}
              <X size={11} />
            </button>
          ))}
          <small>+ Archon, Veritas e Cortex</small>
        </div>
      )}
    </div>
  );
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Pular para o conteúdo
      </a>
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
          className="brand"
        >
          <img src="/brand/ara-ultra.png?v=12.2.1" alt="Ara OS 12 ULTRA" />
        </a>
        <button className="new-chat" onClick={newSession} disabled={busy}>
          <Plus size={17} />
          Nova conversa<span>↗</span>
        </button>
        <span className="nav-label">WORKSPACE</span>
        <nav>
          {nav.map(([id, label, Icon]) => (
            <button key={id} className={view === id ? 'active' : ''} onClick={() => navigate(id)}>
              <Icon size={18} />
              {label}
              {id === 'team' && <span className="nav-count">{agents.length}</span>}
              {id === 'studio' && <span className="nav-new">NOVO</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-recents">
          <span className="nav-label">RECENTES</span>
          {w.sessions.slice(0, 5).map((s) => (
            <button
              key={s.id}
              className={view === 'chat' && s.id === w.activeId ? 'current' : ''}
              onClick={() => {
                update((w) => ({ ...w, activeId: s.id }));
                setActiveRun(s.messages.findLast((m) => m.runId)?.runId || '');
                navigate('chat');
              }}
            >
              <MessageSquare size={13} />
              <span>{s.title}</span>
            </button>
          ))}
          {!w.sessions.length && (
            <p>
              Suas ideias começam
              <br />
              em uma conversa.
            </p>
          )}
        </div>
        <div className="sidebar-bottom">
          <div className="edition-card">
            <span className="edition-icon">
              <Sparkles size={17} />
            </span>
            <div>
              <strong>ULTRA EDITION</strong>
              <small>Mais possibilidades, juntas.</small>
            </div>
            <span className="dot" />
          </div>
          <button
            className={view === 'connections' ? 'settings-link active' : 'settings-link'}
            onClick={() => navigate('connections')}
          >
            <Settings2 size={17} />
            Conexões & preferências
          </button>
          <div className="profile">
            <span className="avatar">A</span>
            <div>
              <strong>Meu workspace</strong>
              <small>Ambiente pessoal · 12.2.1</small>
            </div>
            <button
              className="icon-button"
              aria-label="Alternar tema"
              onClick={() => update((w) => ({ ...w, theme: nextTheme(w.theme) }))}
            >
              {w.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="sidebar-overlay"
          aria-label="Fechar menu"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <div className="row">
            <button
              className="icon-button mobile-menu"
              aria-label="Abrir menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <span className="breadcrumb">Workspace</span>
            <span className="slash">/</span>
            <strong>{titles[view]}</strong>
          </div>
          <div className="row">
            <button
              className="search-trigger"
              onClick={() => {
                setPalette(true);
                setQuery('');
              }}
            >
              <Search size={15} />
              <span>Buscar no workspace</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="topbar-divider" />
            <button
              className="icon-button"
              aria-label="Ver execuções"
              onClick={() => navigate('runs')}
            >
              <History size={18} />
            </button>
            <span className="top-avatar">A</span>
          </div>
        </header>
        <main id="main" className={`main ${view === 'chat' ? 'chat-main' : ''}`}>
          {view === 'home' && (
            <div className="overview page-enter">
              <div className="section-head intro-line">
                <span className="eyebrow">
                  <span className="dot" />
                  SEU ESPAÇO DE INTELIGÊNCIA
                </span>
                <span className="subtle">ARA OS / 12 ULTRA</span>
              </div>
              <section className="hero">
                <div className="hero-copy">
                  <span className="hero-label">
                    <Sparkles size={13} />
                    UM NOVO CAPÍTULO
                  </span>
                  <h1>
                    Sua próxima grande ideia <br />
                    <span className="hero-ending">
                      começa <em>aqui.</em>
                    </span>
                  </h1>
                  <p>
                    Uma equipe de inteligências. Um universo de possibilidades. <br />
                    Pense, construa e crie — tudo no mesmo lugar.
                  </p>
                  <div className="hero-avatars">
                    {AGENTS.slice(0, 5).map((a) => (
                      <AgentIcon key={a.id} agent={a} size={29} />
                    ))}
                    <span>
                      <strong>{agents.length} agentes</strong> prontos para colaborar
                    </span>
                  </div>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="orb-grid" />
                  <div className="orbit orbit-a" />
                  <div className="orbit orbit-b" />
                  <div className="orb">
                    <div className="orb-line" />
                    <span>
                      ara<span>ULTRA</span>
                    </span>
                  </div>
                  <div className="orbit-label orbit-label-a">
                    <span className="dot" />
                    Archon <small>orquestra</small>
                  </div>
                  <div className="orbit-label orbit-label-b">
                    <Sparkles size={13} />
                    Vinta <small>imagina</small>
                  </div>
                  <div className="orb-caption">CONNECTED INTELLIGENCE / ∞</div>
                </div>
              </section>
              {composerUI}
              <div className="quick-prompts">
                <span>EXPLORE</span>
                <button
                  onClick={() =>
                    prepare(
                      'Proponha a arquitetura e a interface de um app de organização pessoal.',
                      ['kernelis', 'lumeta', 'sentinel'],
                    )
                  }
                >
                  <Boxes size={14} />
                  Construir um app
                </button>
                <button onClick={() => navigate('studio')}>
                  <ImageIcon size={14} />
                  Criar uma imagem
                </button>
                <button
                  onClick={() =>
                    prepare('Analise este desafio e compare alternativas: ', [
                      'atlas',
                      'noetra',
                      'janus',
                    ])
                  }
                >
                  <BrainCircuit size={14} />
                  Analisar uma ideia
                </button>
              </div>
              <section className="metrics">
                <div>
                  <span>
                    <Network size={15} />
                    Agentes no ecossistema
                  </span>
                  <strong>
                    {agents.length.toString().padStart(2, '0')}
                    <small>especialidades conectadas</small>
                  </strong>
                </div>
                <div>
                  <span>
                    <Workflow size={15} />
                    Execuções concluídas
                  </span>
                  <strong>
                    {w.runs
                      .filter((r) => r.status === 'complete')
                      .length.toString()
                      .padStart(2, '0')}
                    <small>no histórico local</small>
                  </strong>
                </div>
                <div>
                  <span>
                    <BookOpen size={15} />
                    Memórias salvas
                  </span>
                  <strong>
                    {w.memories.length.toString().padStart(2, '0')}
                    <small>contexto que acompanha você</small>
                  </strong>
                </div>
              </section>
              <section className="workflows-section">
                <div className="section-head">
                  <div>
                    <h2>Do primeiro insight à entrega</h2>
                    <p>Equipes prontas para dar o próximo passo.</p>
                  </div>
                  <button className="text-button" onClick={() => navigate('team')}>
                    Explorar ecossistema
                    <ArrowUpRight size={16} />
                  </button>
                </div>
                <div className="workflow-grid">
                  {WORKFLOWS.slice(1, 4).map((flow, i) => {
                    const Icon = [Boxes, Sparkles, BrainCircuit][i];
                    return (
                      <button
                        className={`workflow-card workflow-${i}`}
                        key={flow.id}
                        onClick={() => prepare(flow.prompt, flow.agents)}
                      >
                        <div className="section-head">
                          <span className="workflow-icon">
                            <Icon size={23} />
                          </span>
                          <ArrowUpRight size={18} />
                        </div>
                        <h3>{flow.name}</h3>
                        <p>{flow.description}</p>
                        <div className="workflow-agents">
                          {flow.agents.map((id) => (
                            <AgentIcon
                              key={id}
                              agent={AGENTS.find((a) => a.id === id)!}
                              size={24}
                            />
                          ))}
                          <span>3 especialistas + coordenação</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
              <div className="overview-footer">
                <span>
                  <ShieldCheck size={14} />
                  Memória local. Credenciais no servidor. Controle seu contexto.
                </span>
                <span>DESIGNED TO THINK BEYOND.</span>
              </div>
            </div>
          )}
          {view === 'chat' && (
            <div className="chat-layout page-enter">
              <section className="conversation">
                <div className="chat-heading">
                  <div>
                    <span className="eyebrow">CONVERSA</span>
                    <h2>{session?.title || 'O próximo passo começa com você'}</h2>
                  </div>
                  <div className="row">
                    <button
                      className="icon-button"
                      disabled={!session}
                      aria-label="Exportar conversa"
                      onClick={() =>
                        session &&
                        download(
                          'ara-conversa.md',
                          `# ${session.title}\n\n` +
                            session.messages
                              .map(
                                (m) => `## ${m.role === 'user' ? 'Você' : 'Ara'}\n\n${m.content}`,
                              )
                              .join('\n\n'),
                        )
                      }
                    >
                      <Download size={17} />
                    </button>
                    <button
                      className="icon-button"
                      disabled={!session || busy}
                      aria-label="Excluir conversa"
                      onClick={() => setConfirm(session?.id || '')}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
                <div className="messages">
                  {!session?.messages.length && (
                    <div className="empty-chat">
                      <span className="large-spark">
                        <Sparkles size={30} />
                      </span>
                      <h2>
                        Ideias grandes merecem
                        <br />
                        uma equipe inteira.
                      </h2>
                      <p>
                        Converse com Cortex ou reúna especialistas.
                        <br />
                        Você define o objetivo. A equipe constrói a resposta.
                      </p>
                      <div className="suggestions">
                        {WORKFLOWS.slice(1).map((f) => (
                          <button key={f.id} onClick={() => prepare(f.prompt, f.agents)}>
                            {f.name}
                            <ArrowUpRight size={15} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {session?.messages.map((m) => (
                    <article className={`message ${m.role}`} key={m.id}>
                      <div className="message-avatar">
                        {m.role === 'user' ? 'V' : <Sparkles size={18} />}
                      </div>
                      <div className="message-body">
                        <div className="message-meta">
                          <strong>
                            {m.role === 'user' ? 'Você' : 'Ara'}
                            {m.role === 'assistant' && <span className="pill">ULTRA</span>}
                          </strong>
                          <time>
                            {new Date(m.createdAt).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </time>
                        </div>
                        {m.content ? (
                          <Markdown text={m.content} />
                        ) : (
                          <p className="muted">
                            {busy
                              ? 'A equipe está trabalhando. Acompanhe as entregas na trilha.'
                              : 'Esta execução não produziu uma resposta final. Consulte a trilha.'}
                          </p>
                        )}
                        <div className="message-actions">
                          <button
                            className="text-button"
                            onClick={() =>
                              navigator.clipboard
                                .writeText(m.content)
                                .then(() => notify('Texto copiado.'))
                                .catch(() => notify('Não foi possível copiar.'))
                            }
                          >
                            <Copy size={12} />
                            Copiar
                          </button>
                          {m.runId && (
                            <button className="text-button" onClick={() => setActiveRun(m.runId!)}>
                              Ver execução
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                  <div ref={bottom} />
                </div>
                {composerUI}
              </section>
              <aside className="chat-inspector">
                <div className="inspector-title">
                  <Network size={17} />
                  <strong>Inteligência em equipe</strong>
                </div>
                {run && session?.messages.some((m) => m.runId === run.id) ? (
                  <RunTimeline run={run} agents={agents} />
                ) : (
                  <>
                    <p className="muted">Cada etapa tem um papel. Cada entrega fica visível.</p>
                    <div className="static-pipeline">
                      {['archon', 'kernelis', 'veritas', 'cortex'].map((id, i) => (
                        <div key={id}>
                          <AgentIcon agent={AGENTS.find((a) => a.id === id)!} />
                          <span>
                            <strong>{AGENTS.find((a) => a.id === id)!.name}</strong>
                            <small>
                              {
                                [
                                  'Planeja o objetivo',
                                  'Especialistas colaboram',
                                  'Revisa as entregas',
                                  'Consolida a resposta',
                                ][i]
                              }
                            </small>
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                <div className="inspector-note">
                  <ShieldCheck size={18} />
                  <p>
                    {w.provider === 'demo'
                      ? 'Você está em demonstração. Conecte um provedor para respostas de IA.'
                      : 'As notas selecionadas são enviadas ao provedor junto com sua mensagem.'}
                  </p>
                </div>
                <button className="secondary full" onClick={() => navigate('connections')}>
                  <Cable size={15} />
                  Gerenciar conexões
                </button>
              </aside>
            </div>
          )}
          {view === 'team' && (
            <Team
              w={w}
              update={update}
              selected={selected}
              setSelected={setSelected}
              notify={notify}
              start={(ids) => {
                setSelected(ids);
                setMode('team');
                navigate('chat');
              }}
            />
          )}
          {view === 'studio' && <Studio token={token} notify={notify} />}
          {view === 'memory' && <Memory w={w} update={update} notify={notify} />}
          {view === 'appearance' && <Appearance w={w} update={update} notify={notify} />}
          {view === 'connections' && (
            <Connections
              w={w}
              update={update}
              token={token}
              setToken={setToken}
              notify={notify}
              busy={busy}
            />
          )}
          {view === 'runs' && (
            <div className="page-enter">
              <div className="page-heading">
                <span className="eyebrow">OBSERVABILIDADE</span>
                <h1>Cada etapa, à vista.</h1>
                <p>Acompanhe entregas, duração e falhas. Até 30 execuções neste navegador.</p>
              </div>
              {!w.runs.length ? (
                <div className="empty-state">
                  <Workflow size={36} />
                  <h2>A primeira execução está por vir.</h2>
                  <p>Inicie uma conversa para acompanhar sua equipe.</p>
                  <button className="primary" onClick={() => navigate('chat')}>
                    Abrir conversa
                    <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="runs-layout">
                  <div className="run-list">
                    {w.runs.map((r) => (
                      <button
                        key={r.id}
                        className={run?.id === r.id ? 'selected' : ''}
                        onClick={() => setActiveRun(r.id)}
                      >
                        <div className="section-head">
                          <span className={`status ${r.status}`}>
                            <StatusIcon status={r.status} />
                            {statusLabel[r.status]}
                          </span>
                          <small>{new Date(r.startedAt).toLocaleString('pt-BR')}</small>
                        </div>
                        <strong>{r.prompt.slice(0, 110)}</strong>
                        <small>
                          {r.steps.length} etapas · {r.demo ? 'Demonstração' : 'Provedor conectado'}
                        </small>
                      </button>
                    ))}
                  </div>
                  {run && (
                    <div className="run-detail panel">
                      <RunTimeline run={run} agents={agents} />
                      <div className="row">
                        <button
                          className="secondary"
                          onClick={() =>
                            download(
                              'ara-execucao.json',
                              JSON.stringify(run, null, 2),
                              'application/json',
                            )
                          }
                        >
                          <Download size={15} />
                          Exportar
                        </button>
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() => prepare(run.prompt)}
                        >
                          Usar pedido novamente
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
      {toast && (
        <div role="status" className="toast">
          <Check size={16} />
          {toast}
          <button className="icon-button" aria-label="Fechar aviso" onClick={() => setToast('')}>
            <X size={14} />
          </button>
        </div>
      )}
      {palette && (
        <Modal title="Ir para…" onClose={() => setPalette(false)}>
          <div className="search-box">
            <Search size={18} />
            <input
              aria-label="Buscar página ou conversa"
              autoFocus
              placeholder="Páginas, conversas…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="command-results">
            {([...nav, ['connections', 'Conexões', Cable]] as typeof nav)
              .filter(([, label]) => label.toLowerCase().includes(query.toLowerCase()))
              .map(([id, label, Icon]) => (
                <button key={id} onClick={() => navigate(id)}>
                  <Icon size={18} />
                  {label}
                  <ArrowUpRight size={16} />
                </button>
              ))}
            {w.sessions
              .filter((s) => s.title.toLowerCase().includes(query.toLowerCase()))
              .slice(0, 8)
              .map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    update((w) => ({ ...w, activeId: s.id }));
                    navigate('chat');
                  }}
                >
                  <MessageSquare size={16} />
                  {s.title}
                </button>
              ))}
          </div>
        </Modal>
      )}
      {confirm && (
        <Modal title="Excluir esta conversa?" onClose={() => setConfirm('')}>
          <p>
            As mensagens serão removidas deste navegador. O histórico de execuções é mantido
            separadamente.
          </p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setConfirm('')}>
              Cancelar
            </button>
            <button
              className="danger"
              onClick={() => {
                update((w) => ({
                  ...w,
                  sessions: w.sessions.filter((s) => s.id !== confirm),
                  activeId: w.activeId === confirm ? '' : w.activeId,
                }));
                setConfirm('');
              }}
            >
              Excluir conversa
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
