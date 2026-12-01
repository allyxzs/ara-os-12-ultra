import { runSchema } from '@/lib/schema';
import { executeRun } from '@/lib/orchestrator';
import { AppError, acquire, authorize, publicError, readJSON } from '@/lib/security';
export const runtime = 'nodejs';
export const maxDuration = 300;
export async function POST(req: Request) {
  try {
    authorize(req, false);
    const result = runSchema.safeParse(await readJSON(req));
    if (!result.success)
      return Response.json(
        {
          error: 'Pedido inválido. Confira os campos e limites.',
          fields: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    authorize(req, result.data.provider !== 'demo');
    const release = acquire(crypto.randomUUID());
    const abort = new AbortController();
    const signal = AbortSignal.any([req.signal, abort.signal, AbortSignal.timeout(280000)]);
    const encoder = new TextEncoder();
    let closed = false;
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: unknown) => {
          if (!closed) {
            try {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
            } catch {
              closed = true;
              abort.abort();
            }
          }
        };
        const heartbeat = setInterval(() => {
          if (!closed) {
            try {
              controller.enqueue(encoder.encode(': heartbeat\n\n'));
            } catch {
              closed = true;
              abort.abort();
            }
          }
        }, 15000);
        try {
          await executeRun(result.data, emit, signal);
        } catch (error) {
          emit({ type: 'error', error: publicError(error) });
        } finally {
          clearInterval(heartbeat);
          release();
          if (!closed) {
            closed = true;
            controller.close();
          }
        }
      },
      cancel() {
        closed = true;
        abort.abort();
        release();
      },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    return Response.json(
      { error: publicError(error) },
      { status: error instanceof AppError ? error.status : 500 },
    );
  }
}
