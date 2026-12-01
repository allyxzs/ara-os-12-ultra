'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  ImagePlus,
  Loader2,
  Maximize2,
  Palette,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
  WandSparkles,
  X,
} from 'lucide-react';
import { imageStore, download } from '@/lib/storage';
import { renderVintaProceduralImage, type VintaStyle } from '@/lib/procedural';
import type { ImageItem } from '@/lib/schema';
import type { Notify } from './Workspace';
import { Modal } from './UI';
const styles = [
  {
    id: 'aether-cyber',
    name: 'Cyber light',
    description: 'Luz neon, contraste e atmosfera futurista.',
  },
  {
    id: 'quantum-nebula',
    name: 'Nebula',
    description: 'Luz cósmica, tons violeta e profundidade.',
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian',
    description: 'Minimalismo escuro, metais dourados e luz dramática.',
  },
  {
    id: 'sugimori-watercolor',
    name: 'Watercolor',
    description: 'Aquarela delicada, textura orgânica e cores suaves.',
  },
  {
    id: 'blueprint-cad',
    name: 'Blueprint',
    description: 'Desenho técnico, linhas precisas e azul profundo.',
  },
  {
    id: 'glitch-matrix',
    name: 'Matrix',
    description: 'Estética digital, verde luminoso e ruído visual.',
  },
];
export default function Studio({ token, notify }: { token: string; notify: Notify }) {
  const [engine, setEngine] = useState<'local' | 'openai'>('local'),
    [prompt, setPrompt] = useState(''),
    [style, setStyle] = useState<VintaStyle>('quantum-nebula'),
    [size, setSize] = useState('1024x1024'),
    [quality, setQuality] = useState('medium'),
    [transparent, setTransparent] = useState(false),
    [seed, setSeed] = useState('');
  const [gallery, setGallery] = useState<ImageItem[]>([]),
    [samples, setSamples] = useState<{ id: string; url: string }[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [preview, setPreview] = useState<ImageItem | null>(null),
    [remove, setRemove] = useState<string>('');
  const controller = useRef<AbortController | null>(null),
    working = useRef(false);
  useEffect(() => {
    imageStore('list')
      .then(setGallery)
      .catch(() => notify('A galeria local não está disponível neste navegador.'));
    setSamples(
      ['quantum-nebula', 'obsidian-gold', 'aether-cyber'].map((s, i) => ({
        id: s,
        url: renderVintaProceduralImage('Ara Ultra collection', s as VintaStyle, 700 + i, 512)
          .dataUrl,
      })),
    );
    return () => controller.current?.abort();
  }, [notify]);
  async function generate() {
    if (working.current || !prompt.trim()) return;
    if (gallery.length >= 50) {
      notify('A galeria tem 50 imagens. Exporte e remova algumas para continuar.');
      return;
    }
    if (seed && (!/^\d+$/.test(seed) || Number(seed) > 4294967295)) {
      setError('A seed deve ser um inteiro entre 0 e 4294967295.');
      return;
    }
    working.current = true;
    setBusy(true);
    setError('');
    const c = new AbortController();
    controller.current = c;
    try {
      let item: ImageItem;
      if (engine === 'local') {
        await new Promise((resolve) => setTimeout(resolve, 60));
        c.signal.throwIfAborted();
        const rendered = renderVintaProceduralImage(
          prompt,
          style,
          seed ? Number(seed) : undefined,
          1024,
        );
        item = {
          id: crypto.randomUUID(),
          prompt,
          style,
          dataUrl: rendered.dataUrl,
          seed: rendered.seed,
          engine: 'Vinta procedural · sem IA',
          size: '1024x1024',
          createdAt: new Date().toISOString(),
        };
      } else {
        const res = await fetch('/api/image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            prompt,
            style: styles.find((s) => s.id === style)?.description,
            size,
            quality,
            background: transparent ? 'transparent' : 'opaque',
          }),
          signal: c.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Falha ao gerar imagem.');
        item = data;
      }
      c.signal.throwIfAborted();
      setGallery((g) => [item, ...g]);
      setPreview(item);
      try {
        await imageStore('put', item);
        notify('Imagem criada e salva na galeria.');
      } catch {
        notify('Imagem criada, mas o armazenamento falhou. Baixe a imagem agora.');
      }
    } catch (e) {
      setError(
        c.signal.aborted
          ? 'Geração interrompida.'
          : e instanceof Error
            ? e.message
            : 'Não foi possível gerar a imagem.',
      );
    } finally {
      working.current = false;
      setBusy(false);
      controller.current = null;
    }
  }
  function saveImage(item: ImageItem) {
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = `ara-ultra-${item.id}.png`;
    a.click();
  }
  return (
    <div className="page-enter">
      <div className="page-heading heading-actions">
        <div>
          <span className="eyebrow">VINTA / IMAGE STUDIO</span>
          <h1>Dê forma à sua imaginação.</h1>
          <p>Do conceito à imagem. Um espaço para experimentar o extraordinário.</p>
        </div>
        <span className="pill">
          <Palette size={13} />
          {gallery.length} / 50 criações locais
        </span>
      </div>
      <div className="studio-layout">
        <section className="studio-controls panel">
          <div className="section-head">
            <h2>Nova criação</h2>
            <WandSparkles size={19} />
          </div>
          <div className="segmented">
            <button
              className={engine === 'local' ? 'active' : ''}
              onClick={() => setEngine('local')}
            >
              Arte local
            </button>
            <button
              className={engine === 'openai' ? 'active' : ''}
              onClick={() => setEngine('openai')}
            >
              Imagem com IA
            </button>
          </div>
          <p className="small muted engine-note">
            {engine === 'local'
              ? 'Composições abstratas procedurais, sem IA. O texto define a seed; não representa objetos do prompt.'
              : 'Geração via OpenAI. Exige chave no servidor e pode consumir créditos. Não há substituição por arte local em caso de erro.'}
          </p>
          <label className="field">
            {engine === 'local' ? 'Nome ou inspiração' : 'Descreva sua imagem'}
            <textarea
              aria-label="Prompt de imagem"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              maxLength={8000}
              rows={5}
              placeholder={
                engine === 'local'
                  ? 'Uma constelação de possibilidades…'
                  : 'Uma cidade flutuante entre nuvens, luz do amanhecer, fotografia cinematográfica…'
              }
            />
          </label>
          <span className="field-label">Direção visual</span>
          <div className="style-grid">
            {styles.map((s, i) => (
              <button
                key={s.id}
                className={style === s.id ? 'selected' : ''}
                onClick={() => setStyle(s.id as VintaStyle)}
              >
                <span className={`style-swatch swatch-${i}`} />
                {s.name}
              </button>
            ))}
          </div>
          {engine === 'local' ? (
            <label className="field">
              Seed opcional
              <input
                type="text"
                inputMode="numeric"
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
                placeholder="Automática pelo texto e estilo"
              />
            </label>
          ) : (
            <>
              <div className="field-grid">
                <label className="field">
                  Formato
                  <select value={size} onChange={(e) => setSize(e.target.value)}>
                    <option value="1024x1024">Quadrado · 1:1</option>
                    <option value="1536x1024">Paisagem · 3:2</option>
                    <option value="1024x1536">Retrato · 2:3</option>
                  </select>
                </label>
                <label className="field">
                  Qualidade
                  <select value={quality} onChange={(e) => setQuality(e.target.value)}>
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                  </select>
                </label>
              </div>
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                />
                Fundo transparente (PNG)
              </label>
            </>
          )}
          {error && (
            <div role="alert" className="error-box">
              {error}
            </div>
          )}
          {busy ? (
            <button className="secondary full" onClick={() => controller.current?.abort()}>
              <Square size={15} />
              Interromper geração
            </button>
          ) : (
            <button
              className="primary full"
              disabled={!prompt.trim()}
              onClick={() => void generate()}
            >
              <Sparkles size={17} />
              {engine === 'local' ? 'Criar composição' : 'Gerar imagem'}
            </button>
          )}
          <p className="small muted center">
            {engine === 'local'
              ? '1024 × 1024 · PNG · renderizado no navegador'
              : '1 imagem por pedido · o tempo depende do provedor'}
          </p>
        </section>
        <section className="studio-canvas">
          <div className="section-head">
            <h2>
              {busy
                ? 'Sua criação está ganhando forma…'
                : gallery.length
                  ? 'Sua galeria'
                  : 'Explore a matéria da imaginação'}
            </h2>
            <span className="eyebrow">
              {gallery.length ? 'SALVO NESTE NAVEGADOR' : 'ESTUDOS PROCEDURAIS'}
            </span>
          </div>
          {busy && (
            <div className="generating">
              <Loader2 size={28} className="spin" />
              <p>Gerando sua imagem…</p>
              <small>Você pode interromper a qualquer momento.</small>
            </div>
          )}
          {gallery.length ? (
            <div className="gallery">
              {gallery.map((item) => (
                <article className="gallery-card" key={item.id}>
                  <button onClick={() => setPreview(item)} className="gallery-image">
                    <img src={item.dataUrl} alt={item.prompt} loading="lazy" />
                    <span>
                      <Maximize2 size={18} />
                    </span>
                  </button>
                  <div className="gallery-meta">
                    <strong>{item.prompt.slice(0, 70)}</strong>
                    <small>{item.engine}</small>
                    <div className="section-head">
                      <span className="small muted">{item.size}</span>
                      <div className="row">
                        <button
                          className="icon-button"
                          aria-label="Baixar imagem"
                          onClick={() => saveImage(item)}
                        >
                          <Download size={15} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Excluir imagem"
                          onClick={() => setRemove(item.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <>
              <div className="sample-hero">
                {samples[0] && (
                  <img
                    src={samples[0].url}
                    alt="Exemplo de composição procedural abstrata violeta"
                  />
                )}
                <div>
                  <span className="pill">VINTA COLLECTION / 001</span>
                  <h2>
                    Além do
                    <br />
                    imaginável.
                  </h2>
                  <p>Cor, luz e possibilidades.</p>
                </div>
              </div>
              <div className="sample-row">
                {samples.slice(1).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setStyle(s.id as VintaStyle);
                      setPrompt('Ara Ultra collection');
                      setEngine('local');
                    }}
                  >
                    <img src={s.url} alt={`Estudo procedural ${s.id}`} />
                    <span>
                      Explorar este estilo
                      <ArrowUpRight size={17} />
                    </span>
                  </button>
                ))}
              </div>
              <p className="small muted">
                Exemplos locais feitos pelo motor procedural. Para cenas e objetos a partir de
                texto, use “Imagem com IA”.
              </p>
            </>
          )}
        </section>
      </div>
      {preview && (
        <Modal title="Sua criação" onClose={() => setPreview(null)} wide>
          <div className="image-preview">
            <img src={preview.dataUrl} alt={preview.prompt} />
          </div>
          <h3>{preview.prompt}</h3>
          <p className="muted small">
            {preview.engine} · {preview.size}
            {preview.seed !== undefined ? ` · seed ${preview.seed}` : ''}
          </p>
          <div className="modal-actions">
            <button
              className="secondary"
              onClick={() => {
                setPrompt(preview.prompt);
                const found = styles.find((s) => s.id === preview.style);
                if (found) setStyle(found.id as VintaStyle);
                setSeed(preview.seed !== undefined ? String(preview.seed) : '');
                setEngine(preview.seed !== undefined ? 'local' : 'openai');
                setSize(preview.size);
                setPreview(null);
              }}
            >
              <RefreshCw size={15} />
              Reutilizar prompt
            </button>
            <button
              className="secondary"
              onClick={() =>
                download(
                  `ara-imagem-${preview.id}.json`,
                  JSON.stringify({ ...preview, dataUrl: undefined }, null, 2),
                  'application/json',
                )
              }
            >
              Metadados
            </button>
            <button className="primary" onClick={() => saveImage(preview)}>
              <Download size={16} />
              Baixar PNG
            </button>
          </div>
        </Modal>
      )}
      {remove && (
        <Modal title="Excluir imagem da galeria?" onClose={() => setRemove('')}>
          <p>Baixe o PNG antes de remover se quiser manter uma cópia.</p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setRemove('')}>
              Cancelar
            </button>
            <button
              className="danger"
              onClick={async () => {
                try {
                  await imageStore('delete', remove);
                  setGallery((g) => g.filter((i) => i.id !== remove));
                  setRemove('');
                } catch {
                  notify('Não foi possível excluir a imagem.');
                }
              }}
            >
              Excluir imagem
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
