import { test, expect } from '@playwright/test';
test('demo team, trace, export and persistence', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Sua próxima grande ideia/ })).toBeVisible();
  await page
    .getByLabel('Mensagem para a equipe')
    .fill('Crie uma API python para organizar tarefas.');
  await page.getByLabel('Enviar mensagem').click();
  await expect(page.locator('.message.assistant')).toContainText('Seu workspace está pronto', {
    timeout: 15000,
  });
  await expect(page.locator('.timeline-foot')).toContainText('Concluído');
  await expect(page.locator('.step.complete')).toHaveCount(4);
  const dl = page.waitForEvent('download');
  await page.getByLabel('Exportar conversa').click();
  expect((await dl).suggestedFilename()).toBe('ara-conversa.md');
  await page.waitForTimeout(650);
  await page.reload();
  await page.getByRole('button', { name: 'Conversas', exact: true }).click();
  await expect(page.locator('.message.user')).toContainText('API python');
  expect(errors).toEqual([]);
});
test('memory selection, custom agent, provider assignment and backup export', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Memória', exact: true }).click();
  await page.getByRole('button', { name: 'Nova nota', exact: true }).click();
  await page.getByLabel('Título', { exact: true }).fill('Projeto Aurora');
  await page.getByLabel('Conteúdo', { exact: true }).fill('O projeto Aurora usa Python e SQLite.');
  await page.getByRole('button', { name: 'Salvar nota' }).click();
  await expect(page.locator('.memory-card')).toContainText('Projeto Aurora');
  await page.getByLabel('Fixar nota', { exact: true }).click();
  await expect(page.locator('.memory-card')).toContainText('Fixada');
  await page.getByRole('button', { name: /Ecossistema/ }).click();
  await page.getByRole('button', { name: 'Criar agente', exact: true }).click();
  await page.getByLabel('Nome', { exact: true }).fill('Prisma');
  await page.getByLabel('Especialidade', { exact: true }).fill('Arquitetura de produto');
  await page
    .getByLabel('Instruções', { exact: true })
    .fill('Você é Prisma. Analise produtos e entregue um roteiro de implementação.');
  await page.getByLabel('Palavras-chave, separadas por vírgula').fill('produto, estratégia');
  await page.getByRole('button', { name: 'Salvar agente' }).click();
  await expect(page.locator('.agent-card').filter({ hasText: 'Prisma' })).toBeVisible();
  await page.getByLabel('Configurar Prisma').click();
  await page.getByLabel('Provedor deste agente').selectOption('ollama');
  await page.getByLabel('Modelo específico').fill('test-model');
  await page.getByRole('button', { name: 'Salvar conexão' }).click();
  await expect(page.locator('.agent-card').filter({ hasText: 'Prisma' })).toContainText('Ollama');
  await page.getByRole('button', { name: 'Conexões & preferências', exact: true }).click();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar backup', exact: true }).click();
  expect((await dl).suggestedFilename()).toBe('ara-ultra-backup.json');
  await page.waitForTimeout(600);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ara-os-12-ultra-v1')!));
  expect(saved.customAgents[0].name).toBe('Prisma');
  expect(saved.memories[0].pinned).toBe(true);
});
test('procedural studio generates a real PNG, persists and deletes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Image Studio/ }).click();
  await page.getByLabel('Prompt de imagem').fill('Constelação ULTRA');
  await page.getByRole('button', { name: 'Criar composição', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.image-preview img')).toHaveAttribute(
    'src',
    /^data:image\/png;base64,/,
  );
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar PNG' }).click();
  expect((await dl).suggestedFilename()).toMatch(/\.png$/);
  await page.getByLabel('Fechar', { exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: /Image Studio/ }).click();
  await expect(page.locator('.gallery-card')).toHaveCount(1);
  await page.getByLabel('Excluir imagem', { exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Excluir imagem', exact: true })
    .click();
  await expect(page.locator('.gallery-card')).toHaveCount(0);
});
test('cancellation leaves the run interrupted', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Mensagem para a equipe').fill('planeje um sistema');
  await page.getByLabel('Enviar mensagem').click();
  await page.getByLabel('Interromper execução').click();
  await page.getByRole('button', { name: 'Execuções', exact: true }).click();
  await expect(page.locator('.run-list')).toContainText('Interrompido');
});
test('mobile navigation, theme, keyboard command palette and no horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel('Abrir menu').click();
  await page.getByLabel('Alternar tema').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: /Ecossistema/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Uma equipe. Infinitas perspectivas.' }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Buscar página ou conversa').fill('Memória');
  await page.getByRole('dialog').getByRole('button', { name: 'Memória' }).click();
  await expect(page.getByRole('heading', { name: 'O que importa, permanece.' })).toBeVisible();
});
test('server validation and authorization do not silently fall back to demo', async ({
  request,
}) => {
  const invalid = await request.post('/api/runs', { data: { prompt: '', provider: 'unknown' } });
  expect(invalid.status()).toBe(400);
  const image = await request.post('/api/image', { data: { prompt: 'A test image' } });
  expect([401, 503]).toContain(image.status());
  expect(await image.json()).not.toHaveProperty('seed');
  const origin = await request.post('/api/runs', {
    headers: { origin: 'https://untrusted.example' },
    data: { prompt: 'hi' },
  });
  expect(origin.status()).toBe(403);
});

test('legacy backup imports timestamps and restores only after confirmation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Conexões & preferências', exact: true }).click();
  const backup = {
    state: {
      sessions: [
        {
          id: 'legacy-session',
          title: 'Conversa importada',
          createdAt: '2026-01-01T12:00:00Z',
          messages: [
            {
              id: 'legacy-message',
              role: 'user',
              content: 'Olá do Ara 12+',
              timestamp: '2026-01-01T12:01:00Z',
            },
          ],
        },
      ],
      memories: [],
      providerConfig: { apiKey: 'EXAMPLE_NOT_REAL' },
    },
  };
  await page.getByLabel('Importar backup', { exact: true }).setInputFiles({
    name: 'legacy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByRole('dialog')).toContainText('1 conversas');
  await page.getByRole('button', { name: 'Restaurar backup', exact: true }).click();
  await page.getByRole('button', { name: 'Conversas', exact: true }).click();
  await expect(page.locator('.message.user')).toContainText('Olá do Ara 12+');
  await page.waitForTimeout(600);
  const raw = await page.evaluate(() => localStorage.getItem('ara-os-12-ultra-v1'));
  expect(raw).not.toContain('EXAMPLE_NOT_REAL');
  expect(JSON.parse(raw!).sessions[0].messages[0].createdAt).toBe('2026-01-01T12:01:00Z');
});

test('ALL BLACK, live colors, independent themes and persistent agent colors', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Aparência', exact: true }).click();
  await page
    .getByRole('group', { name: 'Modo da interface' })
    .getByRole('button', { name: /ALL BLACK/ })
    .click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect(page.locator('.sidebar')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await page.getByLabel('HEX: Fundo da página', { exact: true }).fill('#102030');
  await page.getByLabel('HEX: Fundo da página', { exact: true }).press('Enter');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 32, 48)');
  await page
    .getByRole('group', { name: 'Modo da interface' })
    .getByRole('button', { name: /Claro/ })
    .click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(246, 245, 248)');
  await page
    .getByRole('group', { name: 'Modo da interface' })
    .getByRole('button', { name: /ALL BLACK/ })
    .click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 32, 48)');
  await page.getByRole('button', { name: 'Agentes', exact: true }).click();
  await page.getByLabel('HEX: ARA225', { exact: true }).fill('#ff5522');
  await page.getByLabel('HEX: ARA225', { exact: true }).press('Enter');
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 32, 48)');
  await page.getByRole('button', { name: /Ecossistema/ }).click();
  await page.getByRole('button', { name: 'ARA', exact: true }).click();
  await expect(page.locator('.agent-card')).toHaveCount(6);
  await expect(
    page.locator('.agent-card').filter({ hasText: 'ARA225' }).locator('.agent-icon'),
  ).toHaveCSS('color', 'rgb(255, 85, 34)');
});
test('palette import validates before changing state, export round trips and reset is scoped', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Aparência', exact: true }).click();
  const payload = {
    kind: 'ara-ultra-palette',
    version: 1,
    theme: 'black',
    colors: { bg: '#123456', 'button-bg': '#aa7755' },
    agentColors: { ara225: '#ff5522' },
  };
  const upload = async (value: unknown) =>
    page.getByLabel('Arquivo de paleta').setInputFiles({
      name: 'colors.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    });
  await upload(payload);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  await upload({ ...payload, colors: { bg: 'url(https://example.com)' } });
  await expect(page.locator('.toast')).toContainText('Paleta inválida');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar paleta' }).click();
  const stream = await (await pending).createReadStream();
  const chunks = [];
  for await (const chunk of stream!) chunks.push(chunk);
  expect(JSON.parse(Buffer.concat(chunks).toString())).toEqual(payload);
  await page.getByLabel('Restaurar cores do modo', { exact: true }).click();
  await page.getByRole('button', { name: 'Restaurar cores', exact: true }).click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await page.getByRole('button', { name: 'Agentes', exact: true }).click();
  await expect(page.getByLabel('HEX: ARA225', { exact: true })).toHaveValue('#ff5522');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('transparent PNG identity stays background-free and legible across every palette', async ({
  page,
}) => {
  await page.goto('/');
  const alpha = await page.evaluate(async () => {
    const results = [];
    for (const url of ['/brand/ara-ultra.png?v=12.2.1', '/favicon.png?v=12.2.1']) {
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
      let transparent = 0,
        visible = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] === 0) transparent++;
        if (pixels[i] > 200) visible++;
      }
      results.push({
        transparent,
        visible,
        total: img.width * img.height,
        corners: [
          pixels[3],
          pixels[(img.width - 1) * 4 + 3],
          pixels[(img.height - 1) * img.width * 4 + 3],
          pixels[pixels.length - 1],
        ],
      });
    }
    return results;
  });
  for (const asset of alpha) {
    expect(asset.transparent / asset.total).toBeGreaterThan(0.5);
    expect(asset.visible).toBeGreaterThan(100);
    expect(asset.corners).toEqual([0, 0, 0, 0]);
  }
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.png?v=12.2.1');
  await page.getByRole('button', { name: 'Aparência', exact: true }).click();
  for (const name of ['Ultra Violet', 'ALL BLACK', 'Paper', 'Ocean', 'Forest', 'Ember']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.locator('.brand')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('.brand img')).toHaveCSS(
      'filter',
      `brightness(0) invert(${name === 'Paper' ? '0' : '1'})`,
    );
  }
  for (const [color, invert] of [
    ['#ffffff', '0'],
    ['#000000', '1'],
    ['#f9dd22', '0'],
    ['#180033', '1'],
  ]) {
    await page.getByLabel('HEX: Menu lateral', { exact: true }).fill(color);
    await page.getByLabel('HEX: Menu lateral', { exact: true }).press('Enter');
    await expect(page.locator('.brand img')).toHaveCSS('filter', `brightness(0) invert(${invert})`);
    await expect(page.locator('.brand')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
});
