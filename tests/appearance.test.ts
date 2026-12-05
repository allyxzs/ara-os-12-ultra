import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_PALETTES,
  COLOR_FIELDS,
  THEMES,
  defaultAppearance,
  resolvePalette,
  paletteFileSchema,
  contrastRatio,
} from '../src/lib/appearance';
import { emptyWorkspace, parseWorkspace } from '../src/lib/storage';
test('old ULTRA backups gain independent appearance defaults without losing content', () => {
  const { appearance, ...old } = emptyWorkspace;
  const migrated = parseWorkspace({ ...old, model: 'existing-model' });
  assert.deepEqual(migrated.appearance, defaultAppearance());
  assert.equal(migrated.model, 'existing-model');
  migrated.appearance.colors.dark.bg = '#123456';
  assert.equal(defaultAppearance().colors.dark.bg, undefined);
});
test('ALL BLACK is pure black for primary surfaces and palettes cover every control', () => {
  for (const key of ['bg', 'surface', 'sidebar', 'header', 'card', 'composer-bg'] as const)
    assert.equal(BASE_PALETTES.black[key], '#000000');
  for (const mode of THEMES)
    assert.deepEqual(Object.keys(BASE_PALETTES[mode]).sort(), COLOR_FIELDS.map((f) => f[0]).sort());
  const a = defaultAppearance();
  a.colors.black.bg = '#010203';
  a.colors.dark.bg = '#111222';
  assert.equal(resolvePalette('black', a).bg, '#010203');
  assert.equal(resolvePalette('light', a).bg, BASE_PALETTES.light.bg);
});
test('palette imports reject CSS injection, unknown keys and oversized agent registries', () => {
  const valid = {
    kind: 'ara-ultra-palette',
    version: 1,
    theme: 'black',
    colors: { bg: '#AABBCC' },
    agentColors: { ara225: '#123456' },
  };
  assert.equal(paletteFileSchema.parse(valid).colors.bg, '#aabbcc');
  for (const colors of [
    { bg: 'url(https://example.com)' },
    { unknown: '#000000' },
    { bg: '#fff' },
    { bg: 'red' },
  ])
    assert.equal(paletteFileSchema.safeParse({ ...valid, colors }).success, false);
  assert.equal(
    paletteFileSchema.safeParse({ ...valid, agentColors: { 'x);color:red': '#000000' } }).success,
    false,
  );
  assert.equal(
    paletteFileSchema.safeParse({
      ...valid,
      agentColors: Object.fromEntries(
        Array.from({ length: 41 }, (_, i) => ['agent' + i, '#000000']),
      ),
    }).success,
    false,
  );
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
});
test('full backup preserves all three palettes and rejects invalid imported colors', () => {
  const a = defaultAppearance();
  a.colors.black.bg = '#010101';
  a.colors.light.accent = '#224488';
  a.agentColors.ara225 = '#334455';
  assert.deepEqual(
    parseWorkspace({ ...emptyWorkspace, theme: 'black', appearance: a }).appearance,
    a,
  );
  assert.throws(() =>
    parseWorkspace({
      ...emptyWorkspace,
      appearance: { ...a, colors: { ...a.colors, dark: { bg: 'bad' } } },
    }),
  );
});
