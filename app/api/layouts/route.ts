import { NextResponse } from 'next/server';
import { getLayouts } from '../../../lib/excelLoader';

export async function GET() {
  try {
    const layouts = await getLayouts();
    return NextResponse.json({ layouts });
  } catch (err: any) {
    console.error('GET /api/layouts error', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
}
