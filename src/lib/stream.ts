/** Handles UTF-8 boundaries, SSE multiline events, CRLF and final unterminated frames. */
export async function consumeSSE(
  body: ReadableStream<Uint8Array>,
  onData: (data: string) => void,
  signal?: AbortSignal,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '',
    data: string[] = [];
  const dispatch = () => {
    if (data.length) {
      onData(data.join('\n'));
      data = [];
    }
  };
  const line = (s: string) => {
    s = s.replace(/\r$/, '');
    if (!s) dispatch();
    else if (s.startsWith('data:')) data.push(s.slice(5).replace(/^ /, ''));
  };
  const abort = () => {
    void reader.cancel().catch(() => {});
  };
  signal?.addEventListener('abort', abort, { once: true });
  try {
    while (true) {
      signal?.throwIfAborted();
      const r = await reader.read();
      if (r.done) break;
      buffer += decoder.decode(r.value, { stream: true });
      let i;
      while ((i = buffer.indexOf('\n')) >= 0) {
        line(buffer.slice(0, i));
        buffer = buffer.slice(i + 1);
      }
      if (buffer.length > 2_000_000) throw new Error('SSE frame too large');
    }
    signal?.throwIfAborted();
    buffer += decoder.decode();
    if (buffer) line(buffer);
    dispatch();
  } finally {
    signal?.removeEventListener('abort', abort);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
export async function consumeNDJSON(
  body: ReadableStream<Uint8Array>,
  onData: (data: string) => void,
  signal?: AbortSignal,
) {
  const reader = body.getReader(),
    decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      signal?.throwIfAborted();
      const r = await reader.read();
      if (r.done) break;
      buffer += decoder.decode(r.value, { stream: true });
      let i;
      while ((i = buffer.indexOf('\n')) >= 0) {
        const s = buffer.slice(0, i).trim();
        buffer = buffer.slice(i + 1);
        if (s) onData(s);
      }
      if (buffer.length > 2_000_000) throw new Error('NDJSON frame too large');
    }
    buffer += decoder.decode();
    if (buffer.trim()) onData(buffer.trim());
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
