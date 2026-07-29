import fs from 'fs';
import path from 'path';
import XLSX from 'xlsx';

const DATA_PATH = path.resolve(process.cwd(), 'data', 'slides.xlsx');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, name, description, fields, styles, backgroundImage } = body;

    if (!id || !name || !Array.isArray(fields)) {
      return new Response(JSON.stringify({ error: 'Invalid payload, expected id, name, fields[]' }), { status: 400 });
    }

    let wb: XLSX.WorkBook;
    if (fs.existsSync(DATA_PATH)) {
      wb = XLSX.readFile(DATA_PATH, { cellDates: true });
    } else {
      wb = XLSX.utils.book_new();
    }

    // Layouts sheet
    const layoutsSheet = wb.Sheets['Layouts'];
    const layoutsData: any[] = layoutsSheet ? (XLSX.utils.sheet_to_json(layoutsSheet, { defval: '' }) as any[]) : [];

    // Remove existing rows with same id (upsert)
    const filteredLayouts = layoutsData.filter((r) => String(r['layout_id'] ?? r['layoutId'] ?? '') !== String(id));

    const newLayoutRow = {
      layout_id: id,
      name,
      description: description ?? '',
      fields_json: JSON.stringify(fields),
      bg_image: backgroundImage ?? ''
    };

    filteredLayouts.push(newLayoutRow);

    const wsLayouts = XLSX.utils.json_to_sheet(filteredLayouts);
    wb.Sheets['Layouts'] = wsLayouts;
    if (!wb.SheetNames.includes('Layouts')) wb.SheetNames.push('Layouts');

    // Styles sheet
    const stylesSheet = wb.Sheets['SlideStyles'];
    const stylesData: any[] = stylesSheet ? (XLSX.utils.sheet_to_json(stylesSheet, { defval: '' }) as any[]) : [];

    const filteredStyles = stylesData.filter((r) => String(r['layout_id'] ?? r['layoutId'] ?? '') !== String(id));

    // Build style rows from provided fields/styles
    const styleRows = [];
    for (const f of fields) {
      const fname = f.name;
      const st = (styles && styles[fname]) || f.style || {};
      styleRows.push({
        layout_id: id,
        field_name: fname,
        font_family: st.fontFamily ?? 'Inter',
        font_size_px: Number(st.fontSize ?? 24),
        font_color: st.fontColor ?? '#111827',
        text_align: st.textAlign ?? 'left',
        font_weight: st.fontWeight ?? 'normal',
        line_height: Number(st.lineHeight ?? 1.2),
        margin_bottom_px: Number(st.marginBottom ?? 8),
        padding_px: Number(st.padding ?? 0),
        letter_spacing_px: Number(st.letterSpacing ?? 0)
      });
    }

    const allStyles = [...filteredStyles, ...styleRows];
    const wsStyles = XLSX.utils.json_to_sheet(allStyles);
    wb.Sheets['SlideStyles'] = wsStyles;
    if (!wb.SheetNames.includes('SlideStyles')) wb.SheetNames.push('SlideStyles');

    // Write workbook
    // Ensure data folder exists
    const dir = path.dirname(DATA_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    XLSX.writeFile(wb, DATA_PATH);

    return new Response(JSON.stringify({ ok: true, path: DATA_PATH }), { status: 200 });
  } catch (err: any) {
    console.error('save-layout error', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const id = body.id ?? new URL(req.url).searchParams.get('layoutId');

    if (!id) {
      return new Response(JSON.stringify({ error: 'Missing layout id' }), { status: 400 });
    }

    let wb: XLSX.WorkBook;
    if (fs.existsSync(DATA_PATH)) {
      wb = XLSX.readFile(DATA_PATH, { cellDates: true });
    } else {
      wb = XLSX.utils.book_new();
    }

    const layoutsSheet = wb.Sheets['Layouts'];
    const layoutsData: any[] = layoutsSheet ? (XLSX.utils.sheet_to_json(layoutsSheet, { defval: '' }) as any[]) : [];
    const filteredLayouts = layoutsData.filter((r) => String(r['layout_id'] ?? r['layoutId'] ?? '') !== String(id));
    const wsLayouts = XLSX.utils.json_to_sheet(filteredLayouts);
    wb.Sheets['Layouts'] = wsLayouts;
    if (!wb.SheetNames.includes('Layouts')) wb.SheetNames.push('Layouts');

    const stylesSheet = wb.Sheets['SlideStyles'];
    const stylesData: any[] = stylesSheet ? (XLSX.utils.sheet_to_json(stylesSheet, { defval: '' }) as any[]) : [];
    const filteredStyles = stylesData.filter((r) => String(r['layout_id'] ?? r['layoutId'] ?? '') !== String(id));
    const wsStyles = XLSX.utils.json_to_sheet(filteredStyles);
    wb.Sheets['SlideStyles'] = wsStyles;
    if (!wb.SheetNames.includes('SlideStyles')) wb.SheetNames.push('SlideStyles');

    const dir = path.dirname(DATA_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    XLSX.writeFile(wb, DATA_PATH);

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err: any) {
    console.error('delete-layout error', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
}
