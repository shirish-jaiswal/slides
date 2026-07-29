import { LayoutConfig } from '../types';

type SlideInstance = {
  id: string;
  layoutId: string;
  values: Record<string,string>;
};

async function blobToBase64(blob: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string | null;
      if (result) resolve(result);
      else reject(new Error('Failed to convert image data to base64'));
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read image blob'));
    reader.readAsDataURL(blob);
  });
}

async function resolveImageData(source: string): Promise<string | null> {
  if (!source) return null;
  if (source.startsWith('data:')) {
    return source;
  }

  // Determine MIME type
  let mime = 'image/png';
  const ext = source.split('.').pop()?.toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') mime = 'image/jpeg';
  else if (ext === 'gif') mime = 'image/gif';
  else if (ext === 'webp') mime = 'image/webp';
  else if (ext === 'svg') mime = 'image/svg+xml';

  if (typeof window === 'undefined') {
    // Server-side (Node.js)
    try {
      const isAbsoluteUrl = source.startsWith('http://') || source.startsWith('https://');
      if (!isAbsoluteUrl) {
        const fs = await import('fs');
        const path = await import('path');
        const relativePath = source.startsWith('/') ? source.slice(1) : source;
        const localPath = path.join(process.cwd(), 'public', relativePath);
        if (fs.existsSync(localPath)) {
          const fileBuffer = fs.readFileSync(localPath);
          const b64 = fileBuffer.toString('base64');
          return `data:${mime};base64,${b64}`;
        }
      }

      const res = await fetch(source);
      if (!res.ok) return null;
      const arrayBuffer = await res.arrayBuffer();
      const b64 = Buffer.from(arrayBuffer).toString('base64');
      return `data:${mime};base64,${b64}`;
    } catch (e) {
      console.error('Failed to resolve server-side image data:', e);
      return null;
    }
  } else {
    // Client-side (Browser)
    try {
      const res = await fetch(source);
      if (!res.ok) return null;
      const blob = await res.blob();
      return await blobToBase64(blob);
    } catch {
      return null;
    }
  }
}

function parseTextToParagraphs(val: string, baseStyle: any, textAlign: string) {
  const normalizedVal = val.replace(/\r\n/g, '\n');
  const lines = normalizedVal.split('\n');
  const paragraphs: any[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const normalizedLine = line.replace(/\t/g, '  ');
    const leadingSpaces = normalizedLine.match(/^\s*/)?.[0].length || 0;
    const indentLevel = Math.floor(leadingSpaces / 2);
    const trimmedLine = normalizedLine.trim();

    const opt: any = {
      fontFace: baseStyle.fontFace,
      fontSize: baseStyle.fontSize,
      color: baseStyle.color,
      bold: baseStyle.bold,
      italic: baseStyle.italic,
      underline: baseStyle.underline,
      align: textAlign || 'left'
    };

    if (indentLevel > 0) {
      opt.indentLevel = indentLevel;
    }

    const unorderedMatch = trimmedLine.match(/^([-*•◦▪])\s+(.*)$/);
    const orderedMatch = trimmedLine.match(/^(\d+)[\.\)]\s+(.*)$/);

    if (unorderedMatch) {
      opt.bullet = true;
      paragraphs.push({ text: unorderedMatch[2], options: opt });
    } else if (orderedMatch) {
      opt.bullet = { type: 'number' };
      paragraphs.push({ text: orderedMatch[2], options: opt });
    } else {
      paragraphs.push({ text: trimmedLine || ' ', options: opt });
    }
  }

  return paragraphs;
}

export async function exportDeckAsPptx({ title, slides, layouts }: { title: string; slides: SlideInstance[]; layouts: LayoutConfig[] }) {
  let PptxGenJS: any = null;

  try {
    // Try a browser-safe dynamic import first.
    const mod = await import('pptxgenjs');
    PptxGenJS = (mod && (mod.default ?? mod)) as any;
  } catch {
    try {
      // Fallback for environments that don't statically bundle the module.
      const mod = await (eval as any)("import('pptxgenjs')").catch((e: any) => null);
      PptxGenJS = (mod && (mod.default ?? mod)) as any;
    } catch {
      PptxGenJS = null;
    }
  }

  if (!PptxGenJS) throw new Error('pptxgenjs not available at runtime. Run npm install pptxgenjs to enable PPTX export.');

  const pptx = new PptxGenJS();
  pptx.author = 'Slide Builder';
  pptx.company = '';
  pptx.subject = title;
  pptx.title = title;

  // default slide size in inches for 16:9 in pptxgenjs is 10 x 5.625
  const slideW = 10;
  const slideH = 5.625;

  for (const s of slides) {
    const layout = layouts.find((l) => l.id === s.layoutId);
    const slide = pptx.addSlide();

    if (layout?.backgroundImage) {
      try {
        const bgData = await resolveImageData(layout.backgroundImage);
        if (bgData) {
          slide.background = { data: bgData };
        }
      } catch (e) {
        // ignore
      }
    }

    for (const f of layout?.fields ?? []) {
      const isInputField = f.isInput !== false;
      const val = isInputField ? (s.values[f.name] ?? '') : (s.values[f.name] ?? f.defaultText ?? f.label ?? '');
      const style = (layout?.styles && layout.styles[f.name]) || (f.style as any) || {};
      const left = (f.x ?? 0) / 100 * slideW;
      const top = (f.y ?? 0) / 100 * slideH;
      const w = (f.w ?? 100) / 100 * slideW;
      const h = (f.h ?? 10) / 100 * slideH;

      const opt: any = {
        x: left,
        y: top,
        w,
        h,
        valign: (style as any)?.verticalAlign || 'middle',
        fontFace: style?.fontFamily || 'Arial',
        fontSize: style?.fontSize || 18,
        color: style?.fontColor?.replace('#','') || '000000',
        bold: String(style?.fontWeight).includes('bold') || Number(style?.fontWeight) >= 700,
        italic: style?.fontStyle === 'italic',
        underline: style?.textDecoration === 'underline'
      };

      if (f.type === 'image') {
        if (val) {
          try {
            const imageData = await resolveImageData(val);
            if (imageData) {
              slide.addImage({ data: imageData, x: left, y: top, w, h });
            }
          } catch (e) {
            // ignore
          }
        }
      } else {
        const outerOpt: any = {
          x: left,
          y: top,
          w,
          h,
          valign: (style as any)?.verticalAlign || 'middle',
          align: style?.textAlign || 'left'
        };
        const paragraphs = parseTextToParagraphs(val || f.label || '', opt, style?.textAlign);
        slide.addText(paragraphs, outerOpt);
      }
    }
  }

  if (typeof window === 'undefined') {
    return await pptx.write({ outputType: 'nodebuffer' });
  } else {
    await pptx.writeFile({ fileName: `${title || 'presentation'}.pptx` });
  }
}

export default { exportDeckAsPptx };