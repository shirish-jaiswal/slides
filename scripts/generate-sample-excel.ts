import XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';

const out = path.resolve(process.cwd(), 'data', 'slides.xlsx');

function generate() {
  const layouts = [
    {
      layout_id: 'hero-cover',
      name: 'Hero Cover',
      description: 'Large title with subtitle and image',
      fields_json: JSON.stringify([
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'subtitle', label: 'Subtitle', type: 'textarea' },
        { name: 'heroImg', label: 'Hero Image', type: 'image' }
      ])
    },
    {
      layout_id: 'two-column',
      name: 'Two Column',
      description: 'Left image, right text',
      fields_json: JSON.stringify([
        { name: 'heading', label: 'Heading', type: 'text' },
        { name: 'body', label: 'Body', type: 'textarea' },
        { name: 'image', label: 'Image', type: 'image' }
      ])
    }
  ];

  const styles = [
    {
      layout_id: 'hero-cover',
      field_name: 'title',
      font_family: 'Playfair Display',
      font_size_px: 48,
      font_color: '#0f172a',
      text_align: 'center',
      font_weight: 'bold',
      line_height: 1.1,
      margin_bottom_px: 12,
      padding_px: 0,
      letter_spacing_px: 0
    },
    {
      layout_id: 'hero-cover',
      field_name: 'subtitle',
      font_family: 'Inter',
      font_size_px: 20,
      font_color: '#475569',
      text_align: 'center',
      font_weight: 'normal',
      line_height: 1.4,
      margin_bottom_px: 8,
      padding_px: 0,
      letter_spacing_px: 0
    },
    {
      layout_id: 'two-column',
      field_name: 'heading',
      font_family: 'Roboto',
      font_size_px: 34,
      font_color: '#0f172a',
      text_align: 'left',
      font_weight: 'semibold',
      line_height: 1.2,
      margin_bottom_px: 10,
      padding_px: 0,
      letter_spacing_px: 0
    }
  ];

  const wb = XLSX.utils.book_new();
  const wsLayouts = XLSX.utils.json_to_sheet(layouts);
  const wsStyles = XLSX.utils.json_to_sheet(styles);
  XLSX.utils.book_append_sheet(wb, wsLayouts, 'Layouts');
  XLSX.utils.book_append_sheet(wb, wsStyles, 'SlideStyles');
  XLSX.writeFile(wb, out);
  console.log('Wrote sample Excel to', out);
}

if (require.main === module) {
  generate();
}
