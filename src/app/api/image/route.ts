import { imageSchema } from '@/lib/schema';
import { AppError, acquire, authorize, publicError, readJSON } from '@/lib/security';
export const runtime = 'nodejs';
export const maxDuration = 240;
export async function POST(req: Request) {
  let release: (() => void) | undefined;
  try {
    authorize(req, true);
    const result = imageSchema.safeParse(await readJSON(req, 16000));
    if (!result.success) throw new AppError('Configuração de imagem inválida.');
    const key = process.env.IMAGE_API_KEY || process.env.OPENAI_API_KEY;
    if (!key) throw new AppError('Configure IMAGE_API_KEY ou OPENAI_API_KEY no servidor.', 503);
    const model = process.env.IMAGE_MODEL || 'gpt-image-1.5';
    const { prompt, style, size, quality, background } = result.data;
    release = acquire(crypto.randomUUID());
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        prompt: `${prompt}${style ? '\nDireção de arte: ' + style : ''}`,
        size,
        quality,
        background,
        output_format: 'png',
        n: 1,
      }),
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(230000)]),
      redirect: 'error',
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new AppError(
        `Geração de imagem: HTTP ${response.status}. Confira modelo, acesso e saldo no provedor.`,
        502,
      );
    }
    const data = await response.json();
    const b64 = data.data?.[0]?.b64_json;
    if (
      typeof b64 !== 'string' ||
      !b64 ||
      b64.length > 40_000_000 ||
      !/^[A-Za-z0-9+/=\r\n]+$/.test(b64)
    )
      throw new AppError('O provedor não retornou uma imagem PNG válida.', 502);
    return Response.json({
      id: crypto.randomUUID(),
      prompt,
      style,
      size,
      engine: model,
      dataUrl: `data:image/png;base64,${b64}`,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json(
      { error: publicError(error) },
      { status: error instanceof AppError ? error.status : 502 },
    );
  } finally {
    release?.();
  }
}
