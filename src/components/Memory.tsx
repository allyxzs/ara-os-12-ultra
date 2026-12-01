'use client';
import { useRef, useState } from 'react';
import { BookOpen, Download, FileText, Pin, Plus, Search, Trash2, Upload } from 'lucide-react';
import { download, type Workspace } from '@/lib/storage';
import { memorySchema, type Memory as MemoryItem } from '@/lib/schema';
import type { Notify, Update } from './Workspace';
import { Modal, Markdown } from './UI';
export default function Memory({
  w,
  update,
  notify,
}: {
  w: Workspace;
  update: Update;
  notify: Notify;
}) {
  const [query, setQuery] = useState(''),
    [editing, setEditing] = useState<MemoryItem | null>(null),
    [open, setOpen] = useState(false),
    [title, setTitle] = useState(''),
    [content, setContent] = useState(''),
    [remove, setRemove] = useState('');
  const file = useRef<HTMLInputElement>(null);
  function edit(m?: MemoryItem) {
    setEditing(m || null);
    setTitle(m?.title || '');
    setContent(m?.content || '');
    setOpen(true);
  }
  function save() {
    const result = memorySchema.safeParse({
      id: editing?.id || crypto.randomUUID(),
      title: title.trim(),
      content: content.trim(),
      pinned: editing?.pinned || false,
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    if (!result.success) {
      notify('Preencha título e conteúdo. Limites: 120 e 20.000 caracteres.');
      return;
    }
    if (!editing && w.memories.length >= 100) {
      notify('Limite de 100 notas.');
      return;
    }
    update((w) => ({
      ...w,
      memories: editing
        ? w.memories.map((m) => (m.id === editing.id ? result.data : m))
        : [result.data, ...w.memories],
    }));
    setOpen(false);
    notify('Nota salva.');
  }
  async function importText(f?: File) {
    if (!f) return;
    if (f.size > 20000) {
      notify('Use arquivos TXT ou Markdown com até 20 KB.');
      return;
    }
    edit();
    setTitle(f.name.slice(0, 120));
    setContent(await f.text());
  }
  const items = w.memories
    .filter((m) => `${m.title} ${m.content}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  return (
    <div className="page-enter">
      <div className="page-heading heading-actions">
        <div>
          <span className="eyebrow">MNEMOS / CONTEXTO PESSOAL</span>
          <h1>O que importa, permanece.</h1>
          <p>Notas, referências e preferências que acompanham suas ideias.</p>
        </div>
        <div className="row">
          <button className="secondary" onClick={() => file.current?.click()}>
            <Upload size={16} />
            Importar texto
          </button>
          <button className="primary" onClick={() => edit()}>
            <Plus size={16} />
            Nova nota
          </button>
          <input
            hidden
            ref={file}
            type="file"
            accept=".txt,.md"
            aria-label="Importar nota"
            onChange={(e) => {
              void importText(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>
      <div className="panel memory-policy">
        <div>
          <BookOpen size={22} />
          <div>
            <strong>Contexto sob seu controle</strong>
            <p>
              Busca por palavras-chave: até 4 notas relevantes ou fixadas por execução. Ao ativar,
              essas notas são enviadas ao provedor selecionado.
            </p>
          </div>
        </div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={w.useMemory}
            onChange={(e) => update((w) => ({ ...w, useMemory: e.target.checked }))}
          />
          <span />
          {w.useMemory ? 'Ativado' : 'Desativado'}
        </label>
      </div>
      <div className="filter-toolbar">
        <span className="muted small">{w.memories.length} / 100 notas · armazenamento local</span>
        <label className="search-box">
          <Search size={16} />
          <input
            aria-label="Buscar notas"
            placeholder="Buscar nas memórias…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      {!items.length ? (
        <div className="empty-state">
          <BookOpen size={36} />
          <h2>{query ? 'Nenhuma nota encontrada.' : 'Um espaço para seu contexto.'}</h2>
          <p>Salve preferências, informações de projetos ou referências úteis.</p>
          <button className="secondary" onClick={() => edit()}>
            Criar primeira nota
            <Plus size={16} />
          </button>
        </div>
      ) : (
        <div className="memory-grid">
          {items.map((m) => (
            <article className="memory-card panel" key={m.id}>
              <div className="section-head">
                <FileText size={21} />
                <div className="row">
                  <button
                    className={`icon-button ${m.pinned ? 'pinned' : ''}`}
                    aria-label={m.pinned ? 'Desafixar nota' : 'Fixar nota'}
                    onClick={() =>
                      update((w) => ({
                        ...w,
                        memories: w.memories.map((n) =>
                          n.id === m.id ? { ...n, pinned: !n.pinned } : n,
                        ),
                      }))
                    }
                  >
                    <Pin size={15} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Exportar nota"
                    onClick={() =>
                      download(
                        `${m.title.replace(/[^\p{L}\p{N}-]/gu, '-').slice(0, 60)}.md`,
                        m.content,
                      )
                    }
                  >
                    <Download size={15} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Excluir nota"
                    onClick={() => setRemove(m.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <button className="memory-content" onClick={() => edit(m)}>
                <h3>{m.title}</h3>
                <p>
                  {m.content.slice(0, 240)}
                  {m.content.length > 240 ? '…' : ''}
                </p>
              </button>
              <div className="section-head">
                <small className="muted">{new Date(m.createdAt).toLocaleDateString('pt-BR')}</small>
                <small className="pill">{m.pinned ? 'Fixada' : 'Nota local'}</small>
              </div>
            </article>
          ))}
        </div>
      )}
      {open && (
        <Modal title={editing ? 'Editar memória' : 'Nova memória'} onClose={() => setOpen(false)}>
          <label className="field">
            Título
            <input
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Contexto do meu projeto"
            />
          </label>
          <label className="field">
            Conteúdo
            <textarea
              rows={10}
              value={content}
              maxLength={20000}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Informações úteis para suas próximas conversas…"
            />
          </label>
          <p className="small muted">Evite salvar senhas ou chaves de API como memória.</p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button className="primary" onClick={save}>
              Salvar nota
            </button>
          </div>
        </Modal>
      )}
      {remove && (
        <Modal title="Excluir esta nota?" onClose={() => setRemove('')}>
          <p>Esta ação remove a nota deste navegador.</p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setRemove('')}>
              Cancelar
            </button>
            <button
              className="danger"
              onClick={() => {
                update((w) => ({ ...w, memories: w.memories.filter((m) => m.id !== remove) }));
                setRemove('');
              }}
            >
              Excluir nota
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
