import test from 'node:test';
import assert from 'node:assert/strict';
import { complete } from '../src/lib/providers';
import type { Provider } from '../src/lib/catalog';
const signal = () => new AbortController().signal;
const message = [{ role: 'user' as const, content: 'hello' }];
test('all live adapters parse their wire protocols and use server credentials', async (t) => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };
  try {
    Object.assign(process.env, {
      OPENAI_API_KEY: 'test-only',
      COMPATIBLE_BASE_URL: 'https://example.invalid/v1',
      COMPATIBLE_MODEL: 'test',
      OLLAMA_BASE_URL: 'http://localhost:11434',
      ANTHROPIC_API_KEY: 'test-only',
      GEMINI_API_KEY: 'test-only',
      REMOTE_AGENT_URL: 'http://localhost:9001/run',
      REMOTE_AGENT_TOKEN: 'remote-test-only',
    });
    const cases: [Provider, string][] = [
      ['openai', 'data: {"choices":[{"delta":{"content":"hello"}}]}\n\ndata: [DONE]\n\n'],
      ['compatible', 'data: {"choices":[{"delta":{"content":"hello"}}]}\n\n'],
      ['ollama', '{"message":{"content":"hello"},"done":true}'],
      ['anthropic', 'data: {"type":"content_block_delta","delta":{"text":"hello"}}\n\n'],
      [
        'gemini',
        'data: {"candidates":[{"content":{"parts":[{"text":"secret","thought":true},{"text":"hello"}]}}]}\n\n',
      ],
      ['remote', '{"content":"hello"}'],
    ];
    for (const [provider, body] of cases)
      await t.test(provider, async () => {
        global.fetch = async (url, options) => {
          const headers = options?.headers as Record<string, string>;
          assert.equal(options?.redirect, 'error');
          assert.ok(options?.signal);
          if (provider === 'gemini') {
            assert.equal(headers['x-goog-api-key'], 'test-only');
            assert.ok(!String(url).includes('key='));
          }
          if (provider === 'remote') assert.equal(headers.Authorization, 'Bearer remote-test-only');
          return new Response(body);
        };
        let tokens = '';
        const result = await complete(
          { provider, model: 'test', agentId: 'scribe' },
          message,
          signal(),
          (s) => (tokens += s),
        );
        assert.equal(result, 'hello');
        assert.equal(tokens, 'hello');
      });
  } finally {
    global.fetch = originalFetch;
    for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
    Object.assign(process.env, originalEnv);
  }
});
test('provider errors do not expose upstream response or credentials', async () => {
  const original = global.fetch;
  const old = process.env.OPENAI_API_KEY;
  try {
    process.env.OPENAI_API_KEY = 'secret-test-value';
    global.fetch = async () => new Response('secret-test-value', { status: 401 });
    await assert.rejects(
      () => complete({ provider: 'openai', model: '' }, message, signal()),
      (e: Error) => e.message.includes('HTTP 401') && !e.message.includes('secret-test-value'),
    );
  } finally {
    global.fetch = original;
    if (old === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = old;
  }
});
test('stream provider failure and empty output are surfaced as errors', async () => {
  const original = global.fetch;
  const old = process.env.OPENAI_API_KEY;
  try {
    process.env.OPENAI_API_KEY = 'test';
    global.fetch = async () => new Response('data: {"error":{"message":"bad"}}\n\n');
    await assert.rejects(
      () => complete({ provider: 'openai', model: '' }, message, signal()),
      /interrompeu/,
    );
    global.fetch = async () => new Response('data: [DONE]\n\n');
    await assert.rejects(
      () => complete({ provider: 'openai', model: '' }, message, signal()),
      /não retornou texto/,
    );
  } finally {
    global.fetch = original;
    if (old === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = old;
  }
});
