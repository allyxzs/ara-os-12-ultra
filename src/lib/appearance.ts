import { z } from 'zod';
export const THEMES = ['dark', 'light', 'black'] as const;
export type ThemeMode = (typeof THEMES)[number];
export const THEME_NAMES: Record<ThemeMode, string> = {
  dark: 'Escuro',
  light: 'Claro',
  black: 'ALL BLACK',
};
export const COLOR_FIELDS = [
  ['bg', 'Fundo da página', 'Superfícies'],
  ['surface', 'Painéis e modais', 'Superfícies'],
  ['surface-2', 'Superfícies elevadas', 'Superfícies'],
  ['sidebar', 'Menu lateral', 'Superfícies'],
  ['header', 'Barra superior', 'Superfícies'],
  ['card', 'Cartões de agentes e equipes', 'Superfícies'],
  ['text', 'Texto principal', 'Texto e bordas'],
  ['muted', 'Texto secundário', 'Texto e bordas'],
  ['soft', 'Legendas', 'Texto e bordas'],
  ['line', 'Bordas', 'Texto e bordas'],
  ['line-soft', 'Divisórias', 'Texto e bordas'],
  ['accent', 'Destaque e ícones', 'Ações'],
  ['accent-strong', 'Destaque intenso', 'Ações'],
  ['accent-bg', 'Seleção e destaque suave', 'Ações'],
  ['button-bg', 'Botão principal', 'Ações'],
  ['button-text', 'Texto do botão principal', 'Ações'],
  ['secondary-bg', 'Botão secundário', 'Ações'],
  ['secondary-text', 'Texto do botão secundário', 'Ações'],
  ['focus', 'Contorno de foco', 'Ações'],
  ['composer-bg', 'Compositor da conversa', 'Conversas e campos'],
  ['input-bg', 'Campos de formulário', 'Conversas e campos'],
  ['input-text', 'Texto dos campos', 'Conversas e campos'],
  ['user-bg', 'Mensagem do usuário', 'Conversas e campos'],
  ['user-text', 'Texto do usuário', 'Conversas e campos'],
  ['assistant-bg', 'Mensagem do assistente', 'Conversas e campos'],
  ['assistant-text', 'Texto do assistente', 'Conversas e campos'],
  ['code-bg', 'Blocos de código', 'Conversas e campos'],
  ['code-text', 'Texto do código', 'Conversas e campos'],
  ['green', 'Sucesso', 'Estado e detalhes'],
  ['red', 'Erro', 'Estado e detalhes'],
  ['orb-light', 'Luz do orbe', 'Estado e detalhes'],
  ['orb-dark', 'Sombra do orbe', 'Estado e detalhes'],
  ['nav-active', 'Item ativo do menu', 'Estado e detalhes'],
  ['nav-text', 'Texto ativo do menu', 'Estado e detalhes'],
] as const;
export type ColorKey = (typeof COLOR_FIELDS)[number][0];
export type Palette = Record<ColorKey, string>;
export const colorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/)
  .transform((v) => v.toLowerCase());
const colorKeys = COLOR_FIELDS.map((f) => f[0]);
export const colorOverridesSchema = z
  .record(z.string(), colorSchema)
  .refine(
    (v) => Object.keys(v).every((k) => colorKeys.includes(k as ColorKey)),
    'Cor desconhecida na paleta.',
  );
const agentColorsSchema = z
  .record(z.string().regex(/^[a-z0-9-]{1,80}$/), colorSchema)
  .refine((v) => Object.keys(v).length <= 40, 'Máximo de 40 cores de agentes.');
export const appearanceSchema = z
  .object({
    colors: z
      .object({
        dark: colorOverridesSchema.default({}),
        light: colorOverridesSchema.default({}),
        black: colorOverridesSchema.default({}),
      })
      .default({ dark: {}, light: {}, black: {} }),
    agentColors: agentColorsSchema.default({}),
  })
  .default({ colors: { dark: {}, light: {}, black: {} }, agentColors: {} });
export type Appearance = z.infer<typeof appearanceSchema>;
export const defaultAppearance = (): Appearance => ({
  colors: { dark: {}, light: {}, black: {} },
  agentColors: {},
});
const darkBase = {
  bg: '#101014',
  surface: '#17171d',
  'surface-2': '#1d1d25',
  sidebar: '#121216',
  text: '#eeedf3',
  muted: '#9998a8',
  soft: '#9593a3',
  line: '#2b2b34',
  'line-soft': '#24242c',
  accent: '#c3adff',
  'accent-strong': '#a185ed',
  'accent-bg': '#272033',
  green: '#9acbad',
  red: '#f0a0a8',
};
function completeBase(b: typeof darkBase, extra: Partial<Palette> = {}): Palette {
  return {
    ...b,
    header: b.bg,
    card: b.surface,
    'button-bg': b.accent,
    'button-text': '#21172c',
    'secondary-bg': b.surface,
    'secondary-text': b.text,
    focus: b.accent,
    'composer-bg': b.surface,
    'input-bg': b.bg,
    'input-text': b.text,
    'user-bg': b.bg,
    'user-text': b.text,
    'assistant-bg': b.bg,
    'assistant-text': b.text,
    'code-bg': b.bg,
    'code-text': b.text,
    'orb-light': '#e2cfff',
    'orb-dark': '#34244c',
    'nav-active': b['accent-bg'],
    'nav-text': b.accent,
    ...extra,
  };
}
export const BASE_PALETTES: Record<ThemeMode, Palette> = {
  dark: completeBase(darkBase),
  light: completeBase(
    {
      bg: '#f6f5f8',
      surface: '#ffffff',
      'surface-2': '#eeecf3',
      sidebar: '#fdfcfe',
      text: '#25222e',
      muted: '#6d677b',
      soft: '#746b80',
      line: '#ddd9e6',
      'line-soft': '#e7e3ed',
      accent: '#7251b4',
      'accent-strong': '#6945b1',
      'accent-bg': '#eee7fa',
      green: '#388557',
      red: '#b0394e',
    },
    { 'button-text': '#ffffff' },
  ),
  black: completeBase(
    {
      bg: '#000000',
      surface: '#000000',
      'surface-2': '#111111',
      sidebar: '#000000',
      text: '#f5f5f5',
      muted: '#b5b5b5',
      soft: '#999999',
      line: '#333333',
      'line-soft': '#242424',
      accent: '#eeeeee',
      'accent-strong': '#cccccc',
      'accent-bg': '#161616',
      green: '#c6e7d1',
      red: '#f0a0a8',
    },
    { 'button-text': '#000000', 'orb-light': '#ededed', 'orb-dark': '#111111' },
  ),
};
export function resolvePalette(mode: ThemeMode, a: Appearance): Palette {
  return { ...BASE_PALETTES[mode], ...a.colors[mode] };
}
export function nextTheme(mode: ThemeMode): ThemeMode {
  return THEMES[(THEMES.indexOf(mode) + 1) % THEMES.length];
}
export function applyAppearance(root: HTMLElement, mode: ThemeMode, a: Appearance) {
  root.dataset.theme = mode;
  root.style.setProperty('--brand-invert', brandInvert(resolvePalette(mode, a).sidebar));
  for (const key of Array.from(root.style)) {
    if (key.startsWith('--agent-')) root.style.removeProperty(key);
  }
  for (const [id, color] of Object.entries(a.agentColors))
    root.style.setProperty(`--agent-${id}`, color);
  for (const [key, value] of Object.entries(resolvePalette(mode, a)))
    root.style.setProperty(`--${key}`, value);
}
export const COLOR_PRESETS: {
  id: string;
  name: string;
  mode: ThemeMode;
  colors: Partial<Palette>;
}[] = [
  { id: 'ultra', name: 'Ultra Violet', mode: 'dark', colors: {} },
  { id: 'black', name: 'ALL BLACK', mode: 'black', colors: {} },
  { id: 'paper', name: 'Paper', mode: 'light', colors: {} },
  {
    id: 'ocean',
    name: 'Ocean',
    mode: 'dark',
    colors: {
      bg: '#07121c',
      surface: '#0b1b2a',
      sidebar: '#06101a',
      header: '#07121c',
      card: '#0b1b2a',
      accent: '#78d9ff',
      'accent-strong': '#4fb6dd',
      'accent-bg': '#123345',
      'button-bg': '#78d9ff',
      'button-text': '#04202b',
      'nav-active': '#123345',
      'nav-text': '#78d9ff',
      'composer-bg': '#0b1b2a',
      'input-bg': '#07121c',
      'user-bg': '#07121c',
      'assistant-bg': '#07121c',
      'orb-light': '#a4e9ff',
      'orb-dark': '#16354c',
    },
  },
  {
    id: 'forest',
    name: 'Forest',
    mode: 'dark',
    colors: {
      bg: '#08130f',
      surface: '#112219',
      sidebar: '#07110c',
      header: '#08130f',
      card: '#112219',
      accent: '#a6e4b8',
      'accent-strong': '#71b98b',
      'accent-bg': '#1b3828',
      'button-bg': '#a6e4b8',
      'button-text': '#122b1b',
      'nav-active': '#1b3828',
      'nav-text': '#a6e4b8',
      'composer-bg': '#112219',
      'input-bg': '#08130f',
      'user-bg': '#08130f',
      'assistant-bg': '#08130f',
      'orb-light': '#b9f4c8',
      'orb-dark': '#1c452b',
    },
  },
  {
    id: 'ember',
    name: 'Ember',
    mode: 'black',
    colors: {
      accent: '#ffbb84',
      'accent-strong': '#ee9452',
      'accent-bg': '#29190f',
      'button-bg': '#ffbb84',
      'button-text': '#251404',
      'nav-active': '#29190f',
      'nav-text': '#ffbb84',
      'orb-light': '#ffcb9e',
      'orb-dark': '#42200c',
    },
  },
];
export function contrastRatio(a: string, b: string) {
  const lum = (hex: string) => {
    const v = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export const paletteFileSchema = z
  .object({
    kind: z.literal('ara-ultra-palette'),
    version: z.literal(1),
    theme: z.enum(THEMES),
    colors: colorOverridesSchema,
    agentColors: agentColorsSchema.default({}),
  })
  .strict();

/** Keep the transparent wordmark legible against the actual sidebar color. */
export function brandInvert(background: string): '0' | '1' {
  return contrastRatio('#ffffff', background) >= contrastRatio('#000000', background) ? '1' : '0';
}
