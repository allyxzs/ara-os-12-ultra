/** Reference HTTP adapter. Node.js 22+, no dependencies. Real inference only. */
import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';
const { REMOTE_AGENT_TOKEN, WORKER_CHAT_URL, WORKER_MODEL, WORKER_API_KEY } = process.env;
if (!REMOTE_AGENT_TOKEN || !WORKER_CHAT_URL || !WORKER_MODEL)
  throw new Error('Configure REMOTE_AGENT_TOKEN, WORKER_CHAT_URL and WORKER_MODEL.');
const endpoint = new URL(WORKER_CHAT_URL);
if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password)
  throw new Error('Invalid WORKER_CHAT_URL.');
let active = 0;
const server = http.createServer(async (req, res) => {
  const json = (status, data) => {
    if (!res.destroyed) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    }
  };
  if (req.method !== 'POST' || req.url !== '/run') return json(404, { error: 'Not found' });
  const token = Buffer.from((req.headers.authorization || '').replace(/^Bearer /, '')),
    expected = Buffer.from(REMOTE_AGENT_TOKEN);
  if (token.length !== expected.length || !timingSafeEqual(token, expected))
    return json(401, { error: 'Unauthorized' });
  if (active >= 3) return json(429, { error: 'Busy' });
  active++;
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  try {
    let bytes = 0;
    const chunks = [];
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 600000) {
        json(413, { error: 'Payload too large' });
        req.destroy();
        return;
      }
      chunks.push(chunk);
    }
    let input;
    try {
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return json(400, { error: 'Invalid JSON' });
    }
    if (
      !Array.isArray(input.messages) ||
      !input.messages.length ||
      input.messages.length > 20 ||
      input.messages.some(
        (m) =>
          !['system', 'user', 'assistant'].includes(m.role) ||
          typeof m.content !== 'string' ||
          m.content.length > 100000,
      )
    )
      return json(400, { error: 'Invalid messages' });
    const headers = { 'Content-Type': 'application/json' };
    if (WORKER_API_KEY) headers.Authorization = `Bearer ${WORKER_API_KEY}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: WORKER_MODEL,
        messages: input.messages,
        stream: false,
        max_completion_tokens: 4096,
      }),
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(110000)]),
      redirect: 'error',
    });
    if (!response.ok) {
      await response.body?.cancel();
      return json(502, { error: 'Upstream unavailable' });
    }
    const output = await response.json(),
      content = output.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim() || content.length > 100000)
      return json(502, { error: 'Invalid upstream response' });
    json(200, { content });
  } catch {
    return json(502, { error: 'Agent execution failed' });
  } finally {
    active--;
  }
});
server.listen(Number(process.env.WORKER_PORT) || 9001, '127.0.0.1', () =>
  console.log('Ara remote adapter is listening on loopback.'),
);
