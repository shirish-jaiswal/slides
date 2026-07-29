import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { filename, dataUrl } = body;
    if (!filename || !dataUrl) return new Response(JSON.stringify({ error: 'filename and dataUrl required' }), { status: 400 });

    const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|gif));base64,(.+)$/);
    if (!match) return new Response(JSON.stringify({ error: 'Invalid dataUrl' }), { status: 400 });

    const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
    const b64 = match[3];
    const buffer = Buffer.from(b64, 'base64');

    if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const safeName = `${Date.now()}-${filename.replace(/[^a-z0-9_.-]/gi, '_').toLowerCase()}.${ext}`;
    const outPath = path.join(UPLOAD_DIR, safeName);
    fs.writeFileSync(outPath, buffer);

    // Return public URL
    const url = `/uploads/${safeName}`;
    return new Response(JSON.stringify({ url }), { status: 200 });
  } catch (err: any) {
    console.error('upload-image error', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
}
