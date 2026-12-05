'use client';
import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Network,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AGENTS, PROVIDER_NAMES, WORKFLOWS, type Agent, type Provider } from '@/lib/catalog';
import { customAgentSchema } from '@/lib/schema';
import type { Workspace } from '@/lib/storage';
import type { Notify, Update } from './Workspace';
import { AgentIcon, Modal } from './UI';
export default function Team({
  w,
  update,
  selected,
  setSelected,
  notify,
  start,
}: {
  w: Workspace;
  update: Update;
  selected: string[];
  setSelected: (v: string[]) => void;
  notify: Notify;
  start: (ids: string[]) => void;
}) {
  const [filter, setFilter] = useState('Todos'),
    [query, setQuery] = useState(''),
    [detail, setDetail] = useState<Agent | null>(null),
    [creating, setCreating] = useState(false),
    [edit, setEdit] = useState<Agent | null>(null);
  const [name, setName] = useState(''),
    [role, setRole] = useState(''),
    [instruction, setInstruction] = useState(''),
    [keywords, setKeywords] = useState('');
  const [override, setOverride] = useState<Provider | 'inherit'>('inherit'),
    [model, setModel] = useState('');
  const agents = [...AGENTS, ...w.customAgents];
  const fixed = ['archon', 'veritas', 'cortex'];
  function choose(id: string) {
    if (fixed.includes(id)) return;
    if (selected.includes(id)) setSelected(selected.filter((x) => x !== id));
    else if (selected.length < 3) setSelected([...selected, id]);
    else notify('Selecione até três especialistas por execução.');
  }
  function open(a: Agent) {
    setDetail(a);
    setOverride(w.assignments[a.id]?.provider || 'inherit');
    setModel(w.assignments[a.id]?.model || '');
  }
  function create(agent?: Agent) {
    setEdit(agent || null);
    setName(agent?.name || '');
    setRole(agent?.role || '');
    setInstruction(agent?.instruction || '');
    setKeywords(agent?.keywords.join(', ') || '');
    setCreating(true);
    setDetail(null);
  }
  function save() {
    const parsed = customAgentSchema.safeParse({
      id: edit?.id || `custom-${crypto.randomUUID()}`,
      name: name.trim(),
      role: role.trim(),
      instruction: instruction.trim(),
      description: role.trim(),
      color: '#c1abff',
      group: 'Personalizados',
      keywords: keywords
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    });
    if (!parsed.success) {
      notify(
        'Informe nome, especialidade e instruções com pelo menos 10 caracteres. Use até 20 palavras-chave.',
      );
      return;
    }
    if (!edit && w.customAgents.length >= 20) {
      notify('Limite de 20 agentes personalizados.');
      return;
    }
    update((w) => ({
      ...w,
      customAgents: edit
        ? w.customAgents.map((a) => (a.id === edit.id ? parsed.data : a))
        : [...w.customAgents, parsed.data],
    }));
    setCreating(false);
    notify('Agente salvo no workspace.');
  }
  return (
    <div className="page-enter">
      <div className="page-heading heading-actions">
        <div>
          <span className="eyebrow">INTELIGÊNCIA CONECTADA</span>
          <h1>Uma equipe. Infinitas perspectivas.</h1>
          <p>Selecione até 3 especialistas ou deixe Archon montar sua equipe.</p>
        </div>
        <button className="primary" onClick={() => create()}>
          <Plus size={16} />
          Criar agente
        </button>
      </div>
      <section className="team-flow panel">
        <div className="section-head">
          <span className="eyebrow">
            <Network size={14} />
            COMO SUA EQUIPE COLABORA
          </span>
          <span className="pill">Chamadas independentes</span>
        </div>
        <div className="flow-nodes">
          <div className="flow-node">
            <AgentIcon agent={AGENTS[0]} />
            <strong>Archon</strong>
            <small>01 / PLANEJAR</small>
          </div>
          <ArrowRight className="flow-arrow" size={20} />
          <div className="flow-specialists">
            {(selected.length ? selected : ['kernelis', 'lumeta', 'sentinel']).map((id) => {
              const a = agents.find((a) => a.id === id);
              return (
                a && (
                  <button key={id} onClick={() => open(a)}>
                    <AgentIcon agent={a} size={31} />
                    <span>{a.name}</span>
                  </button>
                )
              );
            })}
            <small>02 / COLABORAR EM PARALELO</small>
          </div>
          <ArrowRight className="flow-arrow" size={20} />
          <div className="flow-node">
            <AgentIcon agent={AGENTS.find((a) => a.id === 'veritas')!} />
            <strong>Veritas</strong>
            <small>03 / REVISAR</small>
          </div>
          <ArrowRight className="flow-arrow" size={20} />
          <div className="flow-node">
            <AgentIcon agent={AGENTS[1]} />
            <strong>Cortex</strong>
            <small>04 / ENTREGAR</small>
          </div>
        </div>
        <div className="team-flow-foot">
          <p>
            {selected.length
              ? `${selected.length} especialistas selecionados`
              : 'Seleção automática por palavras-chave do objetivo'}{' '}
            · até 6 chamadas de modelo.
          </p>
          <button className="text-button" onClick={() => start(selected)}>
            Conversar com a equipe
            <ArrowUpRight size={16} />
          </button>
        </div>
      </section>
      <div className="filter-toolbar">
        <div className="tabs">
          {[
            'Todos',
            'ARA',
            'Coordenação',
            'Construção',
            'Criação',
            'Inteligência',
            'Revisão',
            'Personalizados',
          ].map((f) => (
            <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={15} />
          <input
            aria-label="Buscar agente"
            placeholder="Buscar agente…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="agent-grid">
        {agents
          .filter(
            (a) =>
              (filter === 'Todos' || a.group === filter) &&
              `${a.name} ${a.role}`.toLowerCase().includes(query.toLowerCase()),
          )
          .map((a) => (
            <article
              className={`agent-card ${selected.includes(a.id) ? 'selected' : ''}`}
              key={a.id}
              style={{ '--agent-color': `var(--agent-${a.id}, ${a.color})` } as React.CSSProperties}
            >
              <div className="section-head">
                <AgentIcon agent={a} size={44} />
                <button
                  className="icon-button"
                  aria-label={`Configurar ${a.name}`}
                  onClick={() => open(a)}
                >
                  <Settings2 size={16} />
                </button>
              </div>
              <h3>
                {a.name}
                <small>{a.group}</small>
              </h3>
              <span className="agent-role">{a.role}</span>
              <p>{a.description}</p>
              <div className="agent-card-foot">
                <small>
                  <span className="dot" />
                  {w.assignments[a.id]
                    ? PROVIDER_NAMES[w.assignments[a.id].provider]
                    : 'Provedor da conversa'}
                </small>
                <button
                  className={`select-agent ${selected.includes(a.id) ? 'chosen' : ''}`}
                  disabled={fixed.includes(a.id)}
                  aria-label={`Selecionar ${a.name}`}
                  onClick={() => choose(a.id)}
                >
                  {fixed.includes(a.id) ? (
                    'Base'
                  ) : selected.includes(a.id) ? (
                    <Check size={16} />
                  ) : (
                    <Plus size={16} />
                  )}
                </button>
              </div>
            </article>
          ))}
      </div>
      <div className="panel info-panel">
        <Sparkles size={20} />
        <p>
          Os agentes são especialistas definidos por instruções, executados em chamadas separadas.
          Você pode combinar provedores ou conectar um serviço próprio pelo adaptador remoto. Eles
          não executam código nem pesquisam na internet automaticamente.
        </p>
      </div>
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <div className="agent-detail-header">
            <AgentIcon agent={detail} size={54} />
            <div>
              <h3>{detail.role}</h3>
              <p>{detail.description}</p>
            </div>
          </div>
          <label className="field">
            Provedor deste agente
            <select
              value={override}
              onChange={(e) => setOverride(e.target.value as Provider | 'inherit')}
            >
              <option value="inherit">Usar provedor da conversa</option>
              {Object.entries(PROVIDER_NAMES).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {override !== 'inherit' && (
            <label className="field">
              Modelo específico
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                maxLength={160}
                placeholder="Vazio = modelo padrão do servidor"
              />
            </label>
          )}
          <details className="instruction-details">
            <summary>Ver instruções do agente</summary>
            <p>{detail.instruction}</p>
          </details>
          <p className="small muted">
            No modo demonstração, todos os agentes permanecem locais, independentemente desta
            configuração.
          </p>
          <div className="modal-actions">
            {detail.id.startsWith('custom-') && (
              <>
                <button
                  className="icon-button"
                  aria-label="Excluir agente personalizado"
                  onClick={() => {
                    update((w) => {
                      const assignments = { ...w.assignments };
                      delete assignments[detail.id];
                      return {
                        ...w,
                        customAgents: w.customAgents.filter((a) => a.id !== detail.id),
                        assignments,
                      };
                    });
                    setSelected(selected.filter((id) => id !== detail.id));
                    setDetail(null);
                    notify('Agente personalizado removido.');
                  }}
                >
                  <Trash2 size={17} />
                </button>
                <button className="secondary" onClick={() => create(detail)}>
                  Editar instruções
                </button>
              </>
            )}
            <button
              className="primary"
              onClick={() => {
                update((w) => {
                  const assignments = { ...w.assignments };
                  if (override === 'inherit') delete assignments[detail.id];
                  else assignments[detail.id] = { provider: override, model };
                  return { ...w, assignments };
                });
                setDetail(null);
                notify('Conexão do agente atualizada.');
              }}
            >
              Salvar conexão
              <Check size={15} />
            </button>
          </div>
        </Modal>
      )}
      {creating && (
        <Modal
          title={edit ? 'Editar agente' : 'Um novo especialista'}
          onClose={() => setCreating(false)}
        >
          <p className="muted">
            Defina o papel e o contexto. As instruções serão usadas em uma chamada própria.
          </p>
          <div className="field-grid">
            <label className="field">
              Nome
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                placeholder="Ex.: Prisma"
              />
            </label>
            <label className="field">
              Especialidade
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                maxLength={70}
                placeholder="Ex.: Estratégia de produto"
              />
            </label>
          </div>
          <label className="field">
            Instruções
            <textarea
              rows={6}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              maxLength={4000}
              placeholder="Você é um especialista em… Sua entrega deve conter…"
            />
          </label>
          <label className="field">
            Palavras-chave, separadas por vírgula
            <input
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="produto, estratégia, roadmap"
            />
          </label>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setCreating(false)}>
              Cancelar
            </button>
            <button className="primary" onClick={save}>
              Salvar agente
              <Plus size={16} />
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
