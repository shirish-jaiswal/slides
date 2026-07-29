import { exportDeckAsPptx } from '../../../lib/pptxExporter';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, slides, layouts } = body;

    if (!Array.isArray(slides) || !Array.isArray(layouts)) {
      return new Response(
        JSON.stringify({ error: 'Invalid payload, expected slides and layouts arrays' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const buffer = (await exportDeckAsPptx({ title, slides, layouts })) as Buffer;

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${(title || 'presentation')
          .replace(/\s+/g, '-')
          .toLowerCase()}.pptx"`,
      },
    });
  } catch (err: any) {
    console.error('POST /api/export-pptx error', err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
