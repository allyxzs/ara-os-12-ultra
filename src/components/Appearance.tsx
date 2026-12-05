'use client';
import { useRef, useState } from 'react';
import { Check, Download, Palette as PaletteIcon, RotateCcw, Search, Upload } from 'lucide-react';
import { AGENTS } from '@/lib/catalog';
import {
  BASE_PALETTES,
  COLOR_FIELDS,
  COLOR_PRESETS,
  THEMES,
  THEME_NAMES,
  colorSchema,
  contrastRatio,
  paletteFileSchema,
  resolvePalette,
  type ColorKey,
} from '@/lib/appearance';
import { download, type Workspace } from '@/lib/storage';
import type { Notify, Update } from './Workspace';
import { Modal } from './UI';
function ColorControl({
  name,
  value,
  custom,
  onChange,
  onReset,
}: {
  name: string;
  value: string;
  custom: boolean;
  onChange: (v: string) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null),
    [invalid, setInvalid] = useState(false);
  return (
    <div className="color-control">
      <span>
        {name}
        {custom && <small>Personalizada</small>}
      </span>
      <div className="color-inputs">
        <input
          type="color"
          aria-label={`Cor: ${name}`}
          value={value}
          onChange={(e) => {
            setDraft(null);
            setInvalid(false);
            onChange(e.target.value);
          }}
        />
        <input
          className="hex-input"
          aria-label={`HEX: ${name}`}
          value={draft ?? value}
          maxLength={7}
          aria-invalid={invalid}
          spellCheck={false}
          onChange={(e) => {
            setDraft(e.target.value);
            setInvalid(false);
          }}
          onBlur={() => {
            if (draft === null) return;
            const p = colorSchema.safeParse(draft);
            if (p.success) {
              onChange(p.data);
              setDraft(null);
            } else setInvalid(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') {
              setDraft(null);
              setInvalid(false);
            }
          }}
        />
        <button
          className="icon-button"
          aria-label={`Restaurar ${name}`}
          disabled={!custom}
          onClick={() => {
            setDraft(null);
            setInvalid(false);
            onReset();
          }}
        >
          <RotateCcw size={13} />
        </button>
      </div>
      {invalid && <small className="color-error">Use #RRGGBB.</small>}
    </div>
  );
}
export default function Appearance({
  w,
  update,
  notify,
}: {
  w: Workspace;
  update: Update;
  notify: Notify;
}) {
  const [group, setGroup] = useState('Superfícies'),
    [query, setQuery] = useState(''),
    [reset, setReset] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    colors = resolvePalette(w.theme, w.appearance),
    overrides = w.appearance.colors[w.theme];
  const agents = [...AGENTS, ...w.customAgents];
  const change = (key: ColorKey, value?: string) =>
    update((s) => {
      const next = { ...s.appearance.colors[s.theme] };
      if (value) next[key] = value;
      else delete next[key];
      return {
        ...s,
        appearance: { ...s.appearance, colors: { ...s.appearance.colors, [s.theme]: next } },
      };
    });
  const agentColor = (id: string, value?: string) =>
    update((s) => {
      const next = { ...s.appearance.agentColors };
      if (value) next[id] = value;
      else delete next[id];
      return { ...s, appearance: { ...s.appearance, agentColors: next } };
    });
  async function importPalette(file?: File) {
    if (!file) return;
    if (file.size > 32000) {
      notify('A paleta deve ter até 32 KB.');
      return;
    }
    try {
      const p = paletteFileSchema.parse(JSON.parse(await file.text()));
      update((s) => ({
        ...s,
        theme: p.theme,
        appearance: {
          colors: { ...s.appearance.colors, [p.theme]: p.colors },
          agentColors: p.agentColors,
        },
      }));
      notify('Paleta importada. Os outros modos foram preservados.');
    } catch {
      notify('Paleta inválida. Importe um JSON de cores exportado pelo Ara OS.');
    }
  }
  const pairs = [
    ['Texto principal', 'text', 'bg'],
    ['Texto secundário', 'muted', 'bg'],
    ['Botão principal', 'button-text', 'button-bg'],
    ['Mensagem do usuário', 'user-text', 'user-bg'],
    ['Mensagem do assistente', 'assistant-text', 'assistant-bg'],
  ] as const;
  return (
    <div className="page-enter appearance-page">
      <div className="page-heading heading-actions">
        <div>
          <span className="eyebrow">APARÊNCIA / SEU JEITO DE CRIAR</span>
          <h1>Uma interface com a sua assinatura.</h1>
          <p>Personalize cada área, escolha uma paleta ou entre no ALL BLACK.</p>
        </div>
        <span className="pill">
          <PaletteIcon size={13} />
          {COLOR_FIELDS.length} cores + agentes
        </span>
      </div>
      <div className="theme-modes" role="group" aria-label="Modo da interface">
        {THEMES.map((mode) => (
          <button
            key={mode}
            className={w.theme === mode ? 'selected' : ''}
            aria-pressed={w.theme === mode}
            onClick={() => update((s) => ({ ...s, theme: mode }))}
          >
            <span className={`mode-sample mode-${mode}`}>
              <i />
              <i />
              <i />
            </span>
            <strong>{THEME_NAMES[mode]}</strong>
            <small>
              {mode === 'black'
                ? 'Preto puro. Foco total.'
                : mode === 'dark'
                  ? 'O clássico ULTRA.'
                  : 'Luz e clareza.'}
            </small>
            {w.theme === mode && <Check size={16} />}
          </button>
        ))}
      </div>
      <section className="panel presets-panel">
        <div className="section-head">
          <div>
            <h2>Paletas prontas</h2>
            <p>
              Aplicar uma paleta redefine as cores do modo escolhido. Outros modos e cores dos
              agentes são preservados.
            </p>
          </div>
        </div>
        <div className="preset-list">
          {COLOR_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                update((s) => ({
                  ...s,
                  theme: p.mode,
                  appearance: {
                    ...s.appearance,
                    colors: { ...s.appearance.colors, [p.mode]: p.colors },
                  },
                }));
                notify(`Paleta ${p.name} aplicada.`);
              }}
            >
              <span style={{ background: p.colors.bg || BASE_PALETTES[p.mode].bg }}>
                <i style={{ background: p.colors.accent || BASE_PALETTES[p.mode].accent }} />
              </span>
              {p.name}
            </button>
          ))}
        </div>
      </section>
      <div className="appearance-layout">
        <section className="panel color-editor">
          <div className="section-head">
            <div>
              <h2>Detalhe por detalhe</h2>
              <p>
                Alterações ao vivo · {THEME_NAMES[w.theme]} · {Object.keys(overrides).length} cores
                ajustadas
              </p>
            </div>
            <button
              className="icon-button"
              aria-label="Restaurar cores do modo"
              onClick={() => setReset(true)}
            >
              <RotateCcw size={17} />
            </button>
          </div>
          <label className="search-box">
            <Search size={15} />
            <input
              placeholder="Buscar uma cor…"
              aria-label="Buscar cor"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="tabs color-tabs">
            {[...new Set(COLOR_FIELDS.map((f) => f[2])), 'Agentes'].map((g) => (
              <button
                key={g}
                className={group === g ? 'active' : ''}
                onClick={() => {
                  setGroup(g);
                  setQuery('');
                }}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="color-list">
            {group === 'Agentes'
              ? agents
                  .filter((a) => `${a.name} ${a.id}`.toLowerCase().includes(query.toLowerCase()))
                  .map((a) => (
                    <ColorControl
                      key={a.id}
                      name={a.name}
                      value={w.appearance.agentColors[a.id] || a.color}
                      custom={!!w.appearance.agentColors[a.id]}
                      onChange={(v) => agentColor(a.id, v)}
                      onReset={() => agentColor(a.id)}
                    />
                  ))
              : COLOR_FIELDS.filter((f) =>
                  query ? f[1].toLowerCase().includes(query.toLowerCase()) : f[2] === group,
                ).map(([key, name]) => (
                  <ColorControl
                    key={`${w.theme}-${key}`}
                    name={name}
                    value={colors[key]}
                    custom={!!overrides[key]}
                    onChange={(v) => change(key, v)}
                    onReset={() => change(key)}
                  />
                ))}
            {query &&
              !COLOR_FIELDS.some((f) => f[1].toLowerCase().includes(query.toLowerCase())) &&
              group !== 'Agentes' && <p className="muted small">Nenhuma cor encontrada.</p>}
          </div>
        </section>
        <aside className="appearance-preview">
          <section className="panel">
            <span className="eyebrow">PRÉVIA AO VIVO</span>
            <h2>Seu próximo projeto.</h2>
            <p className="muted small">As mesmas cores da interface, em uma pequena amostra.</p>
            <div className="preview-conversation">
              <div className="preview-user">Vamos construir algo novo?</div>
              <div className="preview-assistant">
                <strong>Ara ULTRA</strong>
                <p>Uma equipe pronta para dar o próximo passo com você.</p>
                <code>idea → plan → create</code>
              </div>
            </div>
            <div className="preview-buttons">
              <button
                className="primary"
                onClick={() => notify('Esta é a prévia do botão principal.')}
              >
                Criar com a equipe
              </button>
              <button
                className="secondary"
                onClick={() => notify('Esta é a prévia do botão secundário.')}
              >
                Explorar
              </button>
            </div>
            <label className="field">
              Exemplo de campo
              <input aria-label="Campo de prévia" placeholder="Sua ideia começa aqui…" />
            </label>
          </section>
          <section className="panel contrast-panel">
            <h3>Legibilidade</h3>
            <p className="small muted">
              Referência de contraste: 4,5:1 para texto comum. Cores com contraste baixo continuam
              disponíveis.
            </p>
            {pairs.map(([label, fg, bg]) => {
              const ratio = contrastRatio(colors[fg], colors[bg]);
              return (
                <div key={label}>
                  <span>{label}</span>
                  <strong className={ratio >= 4.5 ? 'success' : 'error-text'}>
                    {ratio.toFixed(1)}:1
                  </strong>
                </div>
              );
            })}
          </section>
        </aside>
      </div>
      <section className="panel palette-portability">
        <div>
          <h2>Leve suas cores com você</h2>
          <p className="muted small">
            Exporta o modo atual e as cores dos agentes. O backup completo também preserva todos os
            modos.
          </p>
        </div>
        <div className="row wrap">
          <button
            className="secondary"
            onClick={() =>
              download(
                'ara-ultra-paleta.json',
                JSON.stringify(
                  {
                    kind: 'ara-ultra-palette',
                    version: 1,
                    theme: w.theme,
                    colors: overrides,
                    agentColors: w.appearance.agentColors,
                  },
                  null,
                  2,
                ),
                'application/json',
              )
            }
          >
            <Download size={15} />
            Exportar paleta
          </button>
          <button className="secondary" onClick={() => input.current?.click()}>
            <Upload size={15} />
            Importar paleta
          </button>
          <input
            hidden
            ref={input}
            type="file"
            accept=".json,application/json"
            aria-label="Arquivo de paleta"
            onChange={(e) => {
              void importPalette(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </section>
      {reset && (
        <Modal title="Restaurar cores deste modo?" onClose={() => setReset(false)}>
          <p>
            As cores de {THEME_NAMES[w.theme]} voltam ao padrão. Outros modos e cores individuais
            dos agentes permanecem como estão.
          </p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setReset(false)}>
              Cancelar
            </button>
            <button
              className="primary"
              onClick={() => {
                update((s) => ({
                  ...s,
                  appearance: {
                    ...s.appearance,
                    colors: { ...s.appearance.colors, [s.theme]: {} },
                  },
                }));
                setReset(false);
                notify('Cores do modo restauradas.');
              }}
            >
              Restaurar cores
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
