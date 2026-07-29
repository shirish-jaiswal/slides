import fs from 'fs';
import path from 'path';
import XLSX from 'xlsx';
import { LayoutConfig, FieldDefinition, FieldStyle } from '../types';

const DATA_PATH = path.resolve(process.cwd(), 'data', 'slides.xlsx');

function parseLayoutsSheet(sheet: XLSX.WorkSheet): LayoutConfig[] {
  const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  return (json as any[]).map((row) => {
    const id = String(row['layout_id'] ?? row['layoutId'] ?? '');
    const name = String(row['name'] ?? '');
    const description = String(row['description'] ?? '');
    const bgImage = String(row['bg_image'] ?? row['background_image'] ?? '');

    let fields: FieldDefinition[] = [];
    const raw = row['fields_json'] ?? row['fieldsJson'] ?? row['fields'] ?? '';
    try {
      if (Array.isArray(raw)) {
        fields = raw as FieldDefinition[];
      } else if (typeof raw === 'string') {
        fields = raw ? JSON.parse(raw) : [];
      } else if (typeof raw === 'object' && raw !== null) {
        fields = raw as FieldDefinition[];
      } else {
        fields = [];
      }
    } catch (e) {
      console.warn('Failed to parse fields_json for layout', id, e);
      fields = [];
    }

    return {
      id,
      name,
      description,
      fields,
      styles: {},
      backgroundImage: bgImage || undefined
    } as LayoutConfig;
  });
}

function parseStylesSheet(sheet: XLSX.WorkSheet): Array<{ layout_id: string; field_name: string; style: Partial<FieldStyle> }> {
  const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  return (json as any[]).map((r) => ({
    layout_id: String(r['layout_id'] ?? r['layoutId'] ?? ''),
    field_name: String(r['field_name'] ?? r['fieldName'] ?? ''),
    style: {
      fontFamily: String(r['font_family'] ?? 'Inter'),
      fontSize: Number(r['font_size_px'] ?? 24) || 24,
      fontColor: String(r['font_color'] ?? '#111827'),
      textAlign: (String(r['text_align'] ?? 'left') as any) || 'left',
      fontWeight: String(r['font_weight'] ?? 'normal'),
      lineHeight: Number(r['line_height'] ?? 1.2) || 1.2,
      marginBottom: Number(r['margin_bottom_px'] ?? 8) || 8,
      padding: Number(r['padding_px'] ?? 0) || 0,
      letterSpacing: Number(r['letter_spacing_px'] ?? 0) || 0
    } as Partial<FieldStyle>
  }));
}

export async function getLayouts(): Promise<LayoutConfig[]> {
  if (!fs.existsSync(DATA_PATH)) {
    console.warn('slides.xlsx not found at', DATA_PATH);
    return [];
  }

  const workbook = XLSX.readFile(DATA_PATH, { cellDates: true });

  const layoutsSheet = workbook.Sheets['Layouts'];
  const stylesSheet = workbook.Sheets['SlideStyles'];

  const layouts = layoutsSheet ? parseLayoutsSheet(layoutsSheet) : [];
  const stylesRows = stylesSheet ? parseStylesSheet(stylesSheet) : [];

  // merge styles into layouts
  const layoutsMap: Record<string, LayoutConfig> = {};
  layouts.forEach((l) => (layoutsMap[l.id] = l));

  stylesRows.forEach(({ layout_id, field_name, style }) => {
    const layout = layoutsMap[layout_id];
    if (!layout) return;
    layout.styles = layout.styles || {};

    layout.styles[field_name] = {
      fontFamily: (style.fontFamily as string) || 'Inter',
      fontSize: Number(style.fontSize ?? 24),
      fontColor: String(style.fontColor ?? '#111827'),
      textAlign: (style.textAlign as any) || 'left',
      fontWeight: String(style.fontWeight ?? 'normal'),
      lineHeight: Number(style.lineHeight ?? 1.2),
      marginBottom: Number(style.marginBottom ?? 8),
      padding: Number(style.padding ?? 0),
      letterSpacing: Number(style.letterSpacing ?? 0)
    } as FieldStyle;
  });

  return Object.values(layoutsMap);
}

export default getLayouts;
