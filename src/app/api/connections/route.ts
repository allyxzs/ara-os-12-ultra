import { PROVIDERS } from '@/lib/catalog';
import { configured, complete, modelFor } from '@/lib/providers';
import { assignmentSchema } from '@/lib/schema';
import { AppError, acquire, authorize, publicError, readJSON } from '@/lib/security';
export const runtime = 'nodejs';
export async function GET() {
  return Response.json(
    {
      providers: PROVIDERS.map((provider) => ({
        id: provider,
        configured: configured(provider),
        model: modelFor({ provider, model: '' }),
      })),
      images: {
        configured: !!(process.env.IMAGE_API_KEY || process.env.OPENAI_API_KEY),
        model: process.env.IMAGE_MODEL || 'gpt-image-1.5',
      },
      protected: !!process.env.ARA_ACCESS_TOKEN,
      production: process.env.NODE_ENV === 'production',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
export async function POST(req: Request) {
  let release: (() => void) | undefined;
  try {
    authorize(req, false);
    const parsed = assignmentSchema.safeParse(await readJSON(req, 4000));
    if (!parsed.success) throw new AppError('Configuração inválida.');
    authorize(req, parsed.data.provider !== 'demo');
    const t = Date.now();
    release = acquire(crypto.randomUUID());
    if (parsed.data.provider !== 'demo')
      await complete(
        { ...parsed.data, agentId: 'cortex' },
        [{ role: 'user', content: 'Reply with OK only.' }],
        req.signal,
      );
    return Response.json({ ok: true, latencyMs: Date.now() - t, model: modelFor(parsed.data) });
  } catch (error) {
    return Response.json(
      { error: publicError(error) },
      { status: error instanceof AppError ? error.status : 502 },
    );
  } finally {
    release?.();
  }
}
