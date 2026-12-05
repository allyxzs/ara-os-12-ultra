/** Produce real UI screenshots. Run npm run build first. No external model calls. */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
const base = 'http://127.0.0.1:3100';
const server = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '-p', '3100'],
  { stdio: 'ignore', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } },
);
let browser;
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) throw new Error('Preview server unavailable');
  browser = await chromium.launch(
    process.env.PLAYWRIGHT_EXECUTABLE_PATH
      ? {
          executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH,
          args: ['--no-sandbox', '--disable-gpu'],
        }
      : {},
  );
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1120 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await mkdir('docs/media', { recursive: true });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const capture = async (name) => {
    await page.locator('.brand img').evaluate((img) => img.decode());
    await page.waitForTimeout(350);
    await page.screenshot({ path: `docs/media/${name}.png` });
  };
  await capture('overview');
  await page.getByRole('button', { name: /Ecossistema/ }).click();
  await capture('ecosystem');
  await page.getByRole('button', { name: 'ARA', exact: true }).click();
  await page.setViewportSize({ width: 1440, height: 1400 });
  await capture('ara-agents');
  await page.setViewportSize({ width: 1440, height: 1120 });
  await page.getByRole('button', { name: /Image Studio/ }).click();
  await capture('studio');
  await page.getByRole('button', { name: 'Memória', exact: true }).click();
  for (const [title, content] of [
    [
      'Projeto Aurora',
      'Aplicativo de organização de estudos. Interface clara, acessibilidade e foco no que importa.',
    ],
    ['Preferências de trabalho', 'Documentação objetiva, exemplos práticos e decisões explicadas.'],
    ['Direção visual', 'Cores discretas, tipografia bem definida e detalhes em violeta.'],
  ]) {
    await page.getByRole('button', { name: 'Nova nota', exact: true }).click();
    await page.getByLabel('Título', { exact: true }).fill(title);
    await page.getByLabel('Conteúdo', { exact: true }).fill(content);
    await page.getByRole('button', { name: 'Salvar nota' }).click();
  }
  await page
    .locator('.toast button')
    .click()
    .catch(() => {});
  await capture('memory');
  await page.getByRole('button', { name: 'Conexões & preferências', exact: true }).click();
  await capture('connections');
  await page.getByRole('button', { name: 'Visão geral', exact: true }).click();
  await page
    .getByLabel('Mensagem para a equipe')
    .fill('Proponha a arquitetura e a interface do Projeto Aurora.');
  await page.getByLabel('Enviar mensagem').click();
  await page.locator('.timeline-foot').filter({ hasText: 'Concluído' }).waitFor({ timeout: 15000 });
  await capture('conversation');
  await page.getByRole('button', { name: 'Execuções', exact: true }).click();
  await page.locator('.step').first().locator('summary').click();
  await capture('execution');
  await page.getByRole('button', { name: 'Visão geral', exact: true }).click();
  await page.getByLabel('Alternar tema').click();
  await capture('light');
  await page.getByLabel('Alternar tema').click();
  await capture('all-black');
  await page.getByRole('button', { name: 'Aparência', exact: true }).click();
  await capture('appearance');
  await page.getByRole('button', { name: 'Ocean', exact: true }).click();
  await page.locator('.toast button').click();
  await capture('custom-colors');
  await page.getByRole('button', { name: 'Ultra Violet', exact: true }).click();
  await page.getByRole('button', { name: 'Visão geral', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await capture('mobile');
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Saved 13 real UI captures in docs/media.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
