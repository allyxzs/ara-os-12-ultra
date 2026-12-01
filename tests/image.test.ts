import test from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../src/app/api/image/route';
const request = (body: unknown) =>
  new Request('http://localhost/api/image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
    body: JSON.stringify(body),
  });
test('image route forwards size, transparency and quality; saves a PNG response', async () => {
  const originalFetch = global.fetch,
    old = { ...process.env };
  try {
    process.env.ARA_ACCESS_TOKEN = 'test-token';
    process.env.IMAGE_API_KEY = 'test-only';
    global.fetch = async (url, init) => {
      assert.equal(url, 'https://api.openai.com/v1/images/generations');
      const data = JSON.parse(init?.body as string);
      assert.equal(data.size, '1024x1536');
      assert.equal(data.background, 'transparent');
      assert.equal(data.quality, 'high');
      assert.equal(data.n, 1);
      assert.equal(data.output_format, 'png');
      assert.ok(init?.signal);
      return Response.json({ data: [{ b64_json: 'iVBORw0KGgo=' }] });
    };
    const res = await POST(
      request({
        prompt: 'a flower',
        size: '1024x1536',
        quality: 'high',
        background: 'transparent',
      }),
    );
    assert.equal(res.status, 200);
    assert.match((await res.json()).dataUrl, /^data:image\/png;base64,/);
  } finally {
    global.fetch = originalFetch;
    for (const k of Object.keys(process.env)) if (!(k in old)) delete process.env[k];
    Object.assign(process.env, old);
  }
});
test('image upstream failure is explicit and never becomes procedural output', async () => {
  const originalFetch = global.fetch,
    old = { ...process.env };
  try {
    process.env.ARA_ACCESS_TOKEN = 'test-token';
    process.env.IMAGE_API_KEY = 'test-only';
    global.fetch = async () => new Response('private upstream error', { status: 429 });
    const res = await POST(request({ prompt: 'test' })),
      data = await res.json();
    assert.equal(res.status, 502);
    assert.match(data.error, /HTTP 429/);
    assert.equal(data.seed, undefined);
    assert.ok(!data.error.includes('private'));
  } finally {
    global.fetch = originalFetch;
    for (const k of Object.keys(process.env)) if (!(k in old)) delete process.env[k];
    Object.assign(process.env, old);
  }
});
