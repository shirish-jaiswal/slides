import fs from 'fs';
import path from 'path';

const DECKS_DIR = path.resolve(process.cwd(), 'data', 'decks');

function ensureDir() {
  if (!fs.existsSync(DECKS_DIR)) {
    fs.mkdirSync(DECKS_DIR, { recursive: true });
  }
}

export async function GET(req: Request) {
  try {
    ensureDir();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (id) {
      const filePath = path.join(DECKS_DIR, `${id}.json`);
      if (!fs.existsSync(filePath)) {
        return new Response(JSON.stringify({ error: 'Deck not found' }), { status: 404 });
      }
      const data = fs.readFileSync(filePath, 'utf-8');
      return new Response(data, {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // List all decks
    const files = fs.readdirSync(DECKS_DIR);
    const decks = files
      .filter((file) => file.endsWith('.json'))
      .map((file) => {
        const filePath = path.join(DECKS_DIR, file);
        const stat = fs.statSync(filePath);
        try {
          const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          return {
            id: file.replace('.json', ''),
            name: content.name || 'Untitled Presentation',
            updatedAt: stat.mtime.toISOString(),
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean) as any[];

    // Sort by updatedAt descending
    decks.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return new Response(JSON.stringify({ decks }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err: any) {
    console.error('GET decks error', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    ensureDir();
    const body = await req.json();
    const { name, slides } = body;
    let { id } = body;

    if (!name || !Array.isArray(slides)) {
      return new Response(JSON.stringify({ error: 'Invalid payload, expected name, slides[]' }), { status: 400 });
    }

    if (!id) {
      id = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
      if (!id) {
        id = `deck-${Math.random().toString(36).slice(2, 9)}`;
      }
      // Ensure unique filename
      let tempId = id;
      let count = 1;
      while (fs.existsSync(path.join(DECKS_DIR, `${tempId}.json`))) {
        count++;
        tempId = `${id}-${count}`;
      }
      id = tempId;
    }

    const filePath = path.join(DECKS_DIR, `${id}.json`);
    const payload = {
      id,
      name,
      slides,
      updatedAt: new Date().toISOString(),
    };

    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8');

    return new Response(JSON.stringify({ ok: true, id, name }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err: any) {
    console.error('POST decks error', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    ensureDir();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return new Response(JSON.stringify({ error: 'Missing deck id' }), { status: 400 });
    }

    const filePath = path.join(DECKS_DIR, `${id}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err: any) {
    console.error('DELETE deck error', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
}
