import test from 'node:test';
import assert from 'node:assert/strict';
import { AGENTS, selectAgents } from '../src/lib/catalog';
import { runSchema, imageSchema } from '../src/lib/schema';
import { recall, executeRun } from '../src/lib/orchestrator';
import { consumeSSE, consumeNDJSON } from '../src/lib/stream';
import { authorize, readJSON, AppError } from '../src/lib/security';
import { emptyWorkspace, migrateLegacy, parseWorkspace } from '../src/lib/storage';
import type { RunEvent } from '../src/lib/schema';
function stream(text: string, step = 1) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += step) c.enqueue(bytes.slice(i, i + step));
      c.close();
    },
  });
}
test('SSE preserves UTF-8 split boundaries, CRLF, multiline data and last frame', async () => {
  const got: string[] = [];
  await consumeSSE(stream(': keepalive\r\ndata: olá 🌌\r\ndata: mundo\r\n\r\ndata: final'), (s) =>
    got.push(s),
  );
  assert.deepEqual(got, ['olá 🌌\nmundo', 'final']);
});
test('NDJSON processes trailing line without newline', async () => {
  const got: string[] = [];
  await consumeNDJSON(stream('{"token":"é"}\n{"done":true}', 2), (s) => got.push(s));
  assert.deepEqual(got, ['{"token":"é"}', '{"done":true}']);
});
test('routing honors selected specialists and excludes coordinator roles', () => {
  assert.deepEqual(
    selectAgents('qualquer', ['vinta', 'kernelis']).map((a) => a.id),
    ['vinta', 'kernelis'],
  );
  assert.ok(selectAgents('crie código python', []).some((a) => a.id === 'kernelis'));
  assert.ok(selectAgents('sem termos', []).length);
  assert.equal(selectAgents('x', ['archon', 'inexistente']).length, 0);
});
test('bounded memory recall returns relevant and pinned notes only', () => {
  const notes = Array.from({ length: 8 }, (_, i) => ({
    id: String(i),
    title: i === 0 ? 'Preferências' : 'Projeto ' + i,
    content: i % 2 ? 'python API' : 'outro assunto',
    pinned: i === 0,
    createdAt: '',
  }));
  const results = recall('API python', notes);
  assert.equal(results.length, 4);
  assert.ok(results.some((n) => n.pinned));
  assert.ok(results.every((n) => n.pinned || n.content.includes('python')));
});
test('run input rejects excessive agents, prompt and invalid provider', () => {
  assert.equal(runSchema.safeParse({ prompt: ' ' }).success, false);
  assert.equal(runSchema.safeParse({ prompt: 'x', selected: ['a', 'b', 'c', 'd'] }).success, false);
  assert.equal(runSchema.safeParse({ prompt: 'x', provider: 'bad' }).success, false);
  assert.equal(imageSchema.safeParse({ prompt: 'x', size: '900x300' }).success, false);
});
test('orchestrator makes independent calls, overlaps specialists and passes results to synthesis', async () => {
  const events: RunEvent[] = [],
    calls: string[] = [];
  let active = 0,
    peak = 0,
    finalContext = '';
  const input = runSchema.parse({
    prompt: 'build',
    provider: 'openai',
    selected: ['kernelis', 'lumeta'],
    assignments: { lumeta: { provider: 'ollama', model: 'local-test' } },
  });
  await executeRun(
    input,
    (e) => events.push(e),
    new AbortController().signal,
    async (c, m, _s, token) => {
      calls.push(c.agentId!);
      if (['kernelis', 'lumeta'].includes(c.agentId!)) {
        active++;
        peak = Math.max(peak, active);
        await new Promise((r) => setTimeout(r, 10));
        active--;
      }
      if (c.agentId === 'lumeta') assert.equal(c.provider, 'ollama');
      if (c.agentId === 'cortex') finalContext = m[0].content;
      const output = `DELIVERY_${c.agentId}`;
      token?.(output);
      return output;
    },
  );
  assert.equal(peak, 2);
  assert.deepEqual(calls, ['archon', 'kernelis', 'lumeta', 'veritas', 'cortex']);
  assert.match(finalContext, /DELIVERY_kernelis/);
  assert.match(finalContext, /DELIVERY_veritas/);
  assert.equal(events.at(-1)?.type, 'complete');
  assert.ok(events.some((e) => e.type === 'token'));
});
test('one failing specialist is visible while remaining work reaches synthesis', async () => {
  const events: RunEvent[] = [];
  let context = '';
  await executeRun(
    runSchema.parse({ prompt: 'x', provider: 'openai', selected: ['kernelis', 'lumeta'] }),
    (e) => events.push(e),
    new AbortController().signal,
    async (c, m) => {
      if (c.agentId === 'kernelis') throw new AppError('Offline', 502);
      if (c.agentId === 'cortex') context = m[0].content;
      return 'ok';
    },
  );
  assert.ok(events.some((e) => e.type === 'step' && e.step.status === 'error'));
  assert.match(context, /ETAPA FALHOU/);
  assert.equal(events.at(-1)?.type, 'complete');
});
test('all failing specialists stop pipeline before review and synthesis', async () => {
  const calls: string[] = [];
  await assert.rejects(
    () =>
      executeRun(
        runSchema.parse({ prompt: 'x', provider: 'openai', selected: ['kernelis'] }),
        () => {},
        new AbortController().signal,
        async (c) => {
          calls.push(c.agentId!);
          if (c.agentId === 'kernelis') throw new Error('internal');
          return 'ok';
        },
      ),
    /Todos os especialistas/,
  );
  assert.deepEqual(calls, ['archon', 'kernelis']);
});
test('abort propagates to provider and prevents later stages', async () => {
  const c = new AbortController(),
    calls: string[] = [];
  await assert.rejects(() =>
    executeRun(
      runSchema.parse({ prompt: 'x', provider: 'openai' }),
      () => {},
      c.signal,
      async (config, _m, s) => {
        calls.push(config.agentId!);
        c.abort();
        s.throwIfAborted();
        return 'unused';
      },
    ),
  );
  assert.deepEqual(calls, ['archon']);
});
test('demo cannot accidentally call a live assigned provider', async () => {
  let calls = 0;
  await executeRun(
    runSchema.parse({
      prompt: 'olá',
      mode: 'chat',
      assignments: { cortex: { provider: 'openai', model: '' } },
    }),
    () => {},
    new AbortController().signal,
    async () => {
      calls++;
      return 'bad';
    },
  );
  assert.equal(calls, 0);
});
test('backup migration strips old API keys and private thinking', () => {
  const migrated = migrateLegacy({
    state: {
      sessions: [
        {
          id: '1',
          title: 'Legacy',
          createdAt: '2026-01-01',
          messages: [
            {
              id: 'm',
              role: 'assistant',
              content: 'hi',
              timestamp: '2026-01-01',
              thinking: 'private',
            },
          ],
        },
      ],
      memories: [],
      providerConfig: { apiKey: 'NOT_A_REAL_KEY' },
    },
  });
  assert.equal(migrated.sessions[0].messages[0].content, 'hi');
  assert.equal(migrated.sessions[0].messages[0].createdAt, '2026-01-01');
  assert.ok(!JSON.stringify(migrated).includes('private'));
  assert.ok(!JSON.stringify(migrated).includes('NOT_A_REAL_KEY'));
});
test('invalid backup is rejected; interrupted runs become cancelled', () => {
  assert.throws(() => parseWorkspace({ ...emptyWorkspace, customAgents: [{ id: 'archon' }] }));
  const restored = parseWorkspace({
    ...emptyWorkspace,
    runs: [
      {
        id: 'r',
        prompt: 'x',
        status: 'running',
        startedAt: '',
        steps: [],
        memoryIds: [],
        demo: true,
      },
    ],
  });
  assert.equal(restored.runs[0].status, 'cancelled');
});
test('request body cap uses streamed bytes even without content-length', async () => {
  const req = new Request('http://localhost/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'x'.repeat(100) }),
  });
  await assert.rejects(
    () => readJSON(req, 20),
    (e: any) => e.status === 413,
  );
});
test('server guard rejects cross-origin requests and validates access token', () => {
  const original = process.env.ARA_ACCESS_TOKEN;
  try {
    process.env.ARA_ACCESS_TOKEN = 'unit-test-only';
    assert.throws(
      () =>
        authorize(
          new Request('http://localhost/api', { headers: { Origin: 'https://untrusted.example' } }),
          false,
        ),
      /Origem/,
    );
    assert.throws(() => authorize(new Request('http://localhost/api'), true), /token/);
    authorize(
      new Request('http://localhost/api', { headers: { Authorization: 'Bearer unit-test-only' } }),
      true,
    );
  } finally {
    if (original === undefined) delete process.env.ARA_ACCESS_TOKEN;
    else process.env.ARA_ACCESS_TOKEN = original;
  }
});

test('all six ARA specialists participate in orchestration with their actual roles', async () => {
  const ids = ['ara225', 'ara34', 'ara1001', 'ara426', 'ara427', 'ara424'];
  assert.equal(AGENTS.length, 20);
  assert.equal(new Set(AGENTS.map((a) => a.id)).size, 20);
  for (const id of ids) {
    const a = AGENTS.find((a) => a.id === id)!;
    assert.ok(a);
    assert.ok(selectAgents(id, []).some((a) => a.id === id));
    const calls: string[] = [];
    await executeRun(
      runSchema.parse({
        prompt: 'Examine o contexto fornecido',
        provider: 'openai',
        selected: [id],
      }),
      () => {},
      new AbortController().signal,
      async (c, m) => {
        calls.push(c.agentId!);
        if (c.agentId === id) assert.ok(m.some((m) => m.content.includes(a.instruction)));
        return 'Contribuição de teste';
      },
    );
    assert.deepEqual(calls, ['archon', id, 'veritas', 'cortex']);
  }
  assert.match(AGENTS.find((a) => a.id === 'ara34')!.instruction, /F1 e futebol/);
  assert.match(
    AGENTS.find((a) => a.id === 'ara424')!.instruction,
    /Consenso entre agentes não comprova/,
  );
});
