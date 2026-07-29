"use client";

import React from 'react';
import { FieldDefinition, FieldStyle, LayoutConfig } from '../types';

type Placeholder = {
  id: string;
  name: string;
  label: string;
  type: FieldDefinition['type'];
  x: number; // percent
  y: number; // percent
  w: number; // percent
  h: number; // percent
  style: Partial<FieldStyle>;
  isInput?: boolean;
  defaultText?: string;
};

function uid(prefix = 'p') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function LayoutEditor({
  onClose,
  onExport,
  initialLayout
}: {
  onClose: () => void;
  onExport?: (layout: LayoutConfig) => void;
  initialLayout?: LayoutConfig | null;
}) {
  const [name, setName] = React.useState('New Layout');
  const [description, setDescription] = React.useState('');
  const [placeholders, setPlaceholders] = React.useState<Placeholder[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [backgroundImage, setBackgroundImage] = React.useState<string>('');
  const [defaultFont, setDefaultFont] = React.useState<string>('Inter');
  const [defaultFontWeight, setDefaultFontWeight] = React.useState<string>('normal');
  const canvasRef = React.useRef<HTMLDivElement | null>(null);

  // initialize from initialLayout when editing
  React.useEffect(() => {
    if (!initialLayout) return;
    setName(initialLayout.name || '');
    setDescription(initialLayout.description || '');
    setBackgroundImage(initialLayout.backgroundImage || '');
    // build placeholders from fields + styles
    const pls: Placeholder[] = (initialLayout.fields || []).map((f, i) => ({
      id: f.name || `field_${i}`,
      name: f.name,
      label: f.label,
      type: f.type,
      x: f.x ?? 10 + i * 5,
      y: f.y ?? 10 + i * 3,
      w: f.w ?? 30,
      h: f.h ?? 20,
      style: {
        ...(initialLayout.styles?.[f.name] || {}),
        ...(f.style || {})
      },
      isInput: f.isInput !== false,
      defaultText: f.defaultText || ''
    }));
    setPlaceholders(pls);
    if (pls[0]) setSelectedId(pls[0].id);
    // set default font from first placeholder if present
    if (pls[0]?.style?.fontFamily) setDefaultFont(String(pls[0].style.fontFamily));
    if (pls[0]?.style?.fontWeight) setDefaultFontWeight(String(pls[0].style.fontWeight));
  }, [initialLayout]);

  // mouse drag state
  const dragRef = React.useRef<{ id: string; type: 'move' | 'resize'; startX: number; startY: number; start?: Placeholder } | null>(null);

  const fonts = ['Inter', 'Roboto', 'Arial', 'Helvetica', 'Playfair Display', 'Times New Roman', 'Montserrat', 'Lato', 'Georgia'];
  const verticals = ['top','middle','bottom'] as const;

  const addPlaceholder = (type: Placeholder['type']) => {
    const baseName = type === 'image' ? 'image' : 'field';
    let fieldName = `${baseName}_1`;
    let count = 1;
    while (placeholders.some((p) => p.name === fieldName)) {
      count++;
      fieldName = `${baseName}_${count}`;
    }

    const p: Placeholder = {
      id: uid(),
      name: fieldName,
      label: type === 'image' ? 'Image' : type === 'text' ? 'Static Text' : 'Text Area',
      type,
      x: 10 + placeholders.length * 5,
      y: 10 + placeholders.length * 3,
      w: 30,
      h: 20,
      style: {
        fontFamily: defaultFont,
        fontSize: 18,
        fontColor: '#111827',
        textAlign: 'left',
        verticalAlign: 'middle',
        fontWeight: defaultFontWeight,
        fontStyle: 'normal',
        textDecoration: 'none',
        lineHeight: 1.2,
        marginBottom: 8,
        padding: 0,
        letterSpacing: 0
      },
      isInput: type !== 'text',
      defaultText: type === 'text' ? 'Static Label' : ''
    };
    setPlaceholders((s) => [...s, p]);
    setSelectedId(p.id);
  };

  const updatePlaceholder = (id: string, patch: Partial<Placeholder>) => {
    setPlaceholders((s) => s.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const onMouseDownPlaceholder = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const start = placeholders.find((p) => p.id === id);
    if (!start) return;
    dragRef.current = { id, type: 'move', startX, startY, start };
    setSelectedId(id);
  };

  const onMouseDownResize = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const start = placeholders.find((p) => p.id === id);
    if (!start) return;
    dragRef.current = { id, type: 'resize', startX, startY, start };
    setSelectedId(id);
  };

  React.useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const d = dragRef.current;
      const dx = ((e.clientX - d.startX) / rect.width) * 100;
      const dy = ((e.clientY - d.startY) / rect.height) * 100;
      if (d.type === 'move' && d.start) {
        updatePlaceholder(d.id, {
          x: Math.max(0, Math.min(100, d.start.x + dx)),
          y: Math.max(0, Math.min(100, d.start.y + dy))
        });
      } else if (d.type === 'resize' && d.start) {
        updatePlaceholder(d.id, {
          w: Math.max(1, Math.min(100, d.start.w + dx)),
          h: Math.max(1, Math.min(100, d.start.h + dy))
        });
      }
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [placeholders]);

  const exportJSON = () => {
    const fieldNames = placeholders.map(p => p.name);
    const hasDuplicates = fieldNames.some((val, i) => fieldNames.indexOf(val) !== i);
    if (hasDuplicates) {
      alert('Error: All fields must have unique names before exporting.');
      return;
    }

    const hasInvalidText = placeholders.some(p => p.type === 'text' && !p.defaultText?.trim());
    if (hasInvalidText) {
      alert('Error: All Static Text fields must have a default text value.');
      return;
    }

    const layout: LayoutConfig = {
      id: name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-'),
      name,
      description,
      fields: placeholders.map((p) => ({ name: p.name, label: p.label, type: p.type, x: p.x, y: p.y, w: p.w, h: p.h, style: p.style, isInput: p.isInput !== false, defaultText: p.defaultText || '' } as FieldDefinition)),
      styles: placeholders.reduce<Record<string, FieldStyle>>((acc, p) => {
        acc[p.name] = {
          fontFamily: (p.style.fontFamily as string) || 'Inter',
          fontSize: Number(p.style.fontSize ?? 18),
          fontColor: (p.style.fontColor as string) || '#111827',
          textAlign: (p.style.textAlign as any) || 'left',
          fontWeight: (p.style.fontWeight as string) || 'normal',
          lineHeight: Number(p.style.lineHeight ?? 1.2),
          marginBottom: Number(p.style.marginBottom ?? 8),
          padding: Number(p.style.padding ?? 0),
          letterSpacing: Number(p.style.letterSpacing ?? 0)
        };
        return acc;
      }, {}),
      backgroundImage: backgroundImage || undefined
    };

    const blob = new Blob([JSON.stringify(layout, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layout.id || 'layout'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    if (onExport) onExport(layout);
  };

  const saveToServer = async (closeAfter = true) => {
    const fieldNames = placeholders.map(p => p.name);
    const hasDuplicates = fieldNames.some((val, i) => fieldNames.indexOf(val) !== i);
    if (hasDuplicates) {
      alert('Error: All fields must have unique names before saving to Excel.');
      return;
    }

    const hasInvalidText = placeholders.some(p => p.type === 'text' && !p.defaultText?.trim());
    if (hasInvalidText) {
      alert('Error: All Static Text fields must have a default text value.');
      return;
    }

    const layout = {
      id: (initialLayout?.id) ? initialLayout.id : name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-'),
      name,
      description,
      fields: placeholders.map((p) => ({ name: p.name, label: p.label, type: p.type, x: p.x, y: p.y, w: p.w, h: p.h, style: p.style, isInput: p.isInput !== false, defaultText: p.defaultText || '' })),
      styles: placeholders.reduce<Record<string, any>>((acc, p) => { acc[p.name] = p.style || {}; return acc; }, {}),
      backgroundImage: backgroundImage || ''
    };

    try {
      const res = await fetch('/api/save-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(layout)
      });
      if (!res.ok) {
        const body = await res.json();
        alert('Save failed: ' + (body.error || res.statusText));
        return;
      }
      // dispatch event so the app can refresh layouts without a full reload
      try { window.dispatchEvent(new Event('ppt:layoutsChanged')); } catch {}
      alert('Layout saved to data/slides.xlsx');
      if (closeAfter) onClose();
    } catch (err) {
      console.error(err);
      alert('Save error: ' + String(err));
    }
  };

  const removeSelected = () => {
    if (!selectedId) return;
    setPlaceholders((s) => s.filter((p) => p.id !== selectedId));
    setSelectedId(null);
  };

  const selected = placeholders.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded shadow-lg w-[90%] max-w-5xl p-4 flex" style={{ height: '80vh' }}>
        <div style={{ width: 420, paddingRight: 12 }} className="overflow-auto">
          <div className="flex items-center justify-between mb-3">
            <div>
              <input className="border rounded px-2 py-1 w-full" value={name} onChange={(e) => setName(e.target.value)} placeholder="Layout name" />
              <input className="border rounded px-2 py-1 mt-2 w-full" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" />

                <div className="mt-3 flex gap-2">
                  <button className="px-2 py-1 bg-indigo-600 text-white rounded text-sm" onClick={() => addPlaceholder('text')}>Add Text</button>
                  <button className="px-2 py-1 bg-indigo-600 text-white rounded text-sm" onClick={() => addPlaceholder('textarea')}>Add TextArea</button>
                  <button className="px-2 py-1 bg-green-600 text-white rounded text-sm" onClick={() => addPlaceholder('image')}>Add Image</button>
                </div>

                <label className="block text-xs mt-3">Default Font</label>
                <select className="border rounded px-2 py-1 w-full" value={defaultFont} onChange={(e) => setDefaultFont(e.target.value)}>
                  {fonts.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
                <label className="block text-xs mt-2">Default Font Weight</label>
                <select className="border rounded px-2 py-1 w-full" value={defaultFontWeight} onChange={(e) => setDefaultFontWeight(e.target.value)}>
                  <option value="normal">normal</option>
                  <option value="600">600</option>
                  <option value="700">bold</option>
                </select>

                <label className="block text-xs mt-2">Background Image</label>
                <div className="flex flex-col gap-1 mt-1">
                  <input className="border rounded px-2 py-1 w-full text-xs" placeholder="https://..." value={backgroundImage} onChange={(e) => setBackgroundImage(e.target.value)} />
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      className="block w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border file:border-indigo-200 file:text-xs file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const reader = new FileReader();
                          reader.onload = async () => {
                            const dataUrl = String(reader.result || '');
                            const res = await fetch('/api/upload-image', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ filename: file.name, dataUrl }),
                            });
                            const body = await res.json();
                            if (res.ok && body.url) {
                              setBackgroundImage(body.url);
                            } else {
                              alert('Upload failed: ' + (body.error || res.statusText));
                            }
                          };
                          reader.readAsDataURL(file);
                        } catch (err) {
                          console.error(err);
                          alert('Upload error');
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
          </div>

          <div className="space-y-2 mb-3">

          <div className="border rounded p-2 mb-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold">Selected</div>
              <div className="text-xs text-gray-500">{selected ? selected.name : '—'}</div>
            </div>
            {selected ? (
              <div className="mt-2 space-y-2">
                <label className="block text-xs">Name</label>
                <input
                  className={`border rounded px-2 py-1 w-full ${
                    placeholders.some((p) => p.id !== selected.id && p.name === selected.name)
                      ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500'
                      : ''
                  }`}
                  value={selected.name}
                  onChange={(e) => updatePlaceholder(selected.id, { name: e.target.value })}
                />
                {placeholders.some((p) => p.id !== selected.id && p.name === selected.name) && (
                  <div className="text-[10px] text-red-500 font-medium">Warning: Field name must be unique.</div>
                )}
                <label className="block text-xs">Label</label>
                <input className="border rounded px-2 py-1 w-full" value={selected.label} onChange={(e) => updatePlaceholder(selected.id, { label: e.target.value })} />
                {selected.type !== 'text' && (
                  <div className="flex items-center gap-2 mt-3">
                    <input
                      type="checkbox"
                      id="isInputCheckbox"
                      checked={selected.isInput !== false}
                      onChange={(e) => updatePlaceholder(selected.id, { isInput: e.target.checked })}
                    />
                    <label htmlFor="isInputCheckbox" className="text-xs font-semibold">Use as form input</label>
                  </div>
                )}
                {selected.type === 'text' ? (
                  <>
                    <label className="block text-xs font-semibold mt-2 text-indigo-700">Static Text (Mandatory)</label>
                    <textarea
                      className={`border rounded px-2 py-1 w-full text-sm ${
                        !selected.defaultText?.trim() ? 'border-red-500 bg-red-50 focus:ring-red-500' : ''
                      }`}
                      rows={3}
                      value={selected.defaultText ?? ''}
                      onChange={(e) => updatePlaceholder(selected.id, { defaultText: e.target.value, isInput: false })}
                      placeholder="Enter the fixed static text displayed on this layout"
                    />
                    {!selected.defaultText?.trim() && (
                      <div className="text-[10px] text-red-500 font-medium">Static text is required.</div>
                    )}
                  </>
                ) : (
                  <>
                    <label className="block text-xs mt-2">Default text</label>
                    <textarea
                      className="border rounded px-2 py-1 w-full"
                      rows={3}
                      value={selected.defaultText ?? ''}
                      onChange={(e) => updatePlaceholder(selected.id, { defaultText: e.target.value })}
                      placeholder="Shown when this field is static"
                    />
                  </>
                )}
                <label className="block text-xs">X (%)</label>
                <input type="number" className="border rounded px-2 py-1 w-full" value={Math.round(selected.x)} onChange={(e) => updatePlaceholder(selected.id, { x: Number(e.target.value) })} />
                <label className="block text-xs">Y (%)</label>
                <input type="number" className="border rounded px-2 py-1 w-full" value={Math.round(selected.y)} onChange={(e) => updatePlaceholder(selected.id, { y: Number(e.target.value) })} />
                <label className="block text-xs">W (%)</label>
                <input type="number" className="border rounded px-2 py-1 w-full" value={Math.round(selected.w)} onChange={(e) => updatePlaceholder(selected.id, { w: Number(e.target.value) })} />
                <label className="block text-xs">H (%)</label>
                <input type="number" className="border rounded px-2 py-1 w-full" value={Math.round(selected.h)} onChange={(e) => updatePlaceholder(selected.id, { h: Number(e.target.value) })} />

                <div className="pt-2">
                  <div className="font-semibold text-sm">Text Styles</div>
                  <label className="block text-xs">Font Family</label>
                  <select className="border rounded px-2 py-1 w-full" value={String(selected.style.fontFamily ?? defaultFont)} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, fontFamily: e.target.value } })}>
                    {fonts.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>

                  <label className="block text-xs">Font Weight</label>
                  <select className="border rounded px-2 py-1 w-full" value={String(selected.style.fontWeight ?? defaultFontWeight)} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, fontWeight: e.target.value } })}>
                    <option value="100">100</option>
                    <option value="200">200</option>
                    <option value="300">300</option>
                    <option value="400">normal</option>
                    <option value="600">600</option>
                    <option value="700">bold</option>
                    <option value="800">800</option>
                    <option value="900">900</option>
                  </select>

                  <label className="block text-xs">Font Style</label>
                  <select className="border rounded px-2 py-1 w-full" value={String(selected.style.fontStyle ?? 'normal')} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, fontStyle: e.target.value as any } })}>
                    <option value="normal">Normal</option>
                    <option value="italic">Italic</option>
                  </select>

                  <label className="block text-xs">Text Decoration</label>
                  <select className="border rounded px-2 py-1 w-full" value={String(selected.style.textDecoration ?? 'none')} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, textDecoration: e.target.value as any } })}>
                    <option value="none">None</option>
                    <option value="underline">Underline</option>
                  </select>

                  <label className="block text-xs">Vertical Align</label>
                  <select className="border rounded px-2 py-1 w-full" value={String(selected.style.verticalAlign ?? 'middle')} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, verticalAlign: e.target.value as any } })}>
                    <option value="top">Top</option>
                    <option value="middle">Middle</option>
                    <option value="bottom">Bottom</option>
                  </select>

                  <label className="block text-xs">Font Size</label>
                  <input type="number" className="border rounded px-2 py-1 w-full" value={Number(selected.style.fontSize ?? 18)} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, fontSize: Number(e.target.value) } })} />
                  <label className="block text-xs">Color</label>
                  <input type="color" className="border rounded px-2 py-1 w-full" value={String(selected.style.fontColor ?? '#111827')} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, fontColor: e.target.value } })} />
                  <label className="block text-xs">Text Align</label>
                  <select className="border rounded px-2 py-1 w-full" value={String(selected.style.textAlign ?? 'left')} onChange={(e) => updatePlaceholder(selected.id, { style: { ...selected.style, textAlign: e.target.value as any } })}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                    <option value="justify">Justify</option>
                  </select>
                </div>

                <div className="pt-2 flex gap-2">
                  <button className="px-3 py-1 rounded bg-red-600 text-white text-sm" onClick={removeSelected}>Delete</button>
                </div>
              </div>
            ) : (
              <div className="text-sm text-gray-500 mt-2">No placeholder selected</div>
            )}
          </div>

          <div className="flex gap-2">
            <button className="px-3 py-2 bg-indigo-600 text-white rounded" onClick={exportJSON}>Export JSON</button>
            <button className="px-3 py-2 bg-emerald-600 text-white rounded" onClick={() => saveToServer(true)}>Save to Excel</button>
            <button className="px-3 py-2 bg-gray-200 rounded" onClick={onClose}>Close</button>
          </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div
            ref={canvasRef}
            className="relative bg-white border shadow w-full"
            style={{ width: '100%', maxWidth: 900, aspectRatio: '16/9', backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined, backgroundSize: backgroundImage ? 'cover' : undefined, backgroundPosition: backgroundImage ? 'center' : undefined }}
            onMouseDown={() => setSelectedId(null)}
            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
            onDrop={async (e) => {
              e.preventDefault();
              const rect = canvasRef.current?.getBoundingClientRect();
              if (!rect) return;
              const files = Array.from(e.dataTransfer.files || []);
              if (files.length === 0) return;
              // process image files only, create image placeholder at drop position
              for (const file of files) {
                if (!file.type.startsWith('image/')) continue;
                try {
                  // read file as dataURL
                  const dataUrl = await new Promise<string>((res, rej) => {
                    const r = new FileReader();
                    r.onload = () => res(String(r.result || ''));
                    r.onerror = () => rej(new Error('File read error'));
                    r.readAsDataURL(file);
                  });

                  // upload to server
                  const resp = await fetch('/api/upload-image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: file.name, dataUrl }) });
                  const body = await resp.json();
                  if (!resp.ok) { alert('Upload failed: ' + (body.error || resp.statusText)); continue; }
                  const url = body.url;

                  // compute drop position in percent relative to canvas
                  const x = ((e.clientX - rect.left) / rect.width) * 100;
                  const y = ((e.clientY - rect.top) / rect.height) * 100;

                  // create new image placeholder centered at drop
                  let imgName = 'image_1';
                  let imgCount = 1;
                  while (placeholders.some((p) => p.name === imgName)) {
                    imgCount++;
                    imgName = `image_${imgCount}`;
                  }

                  const newP: Placeholder = {
                    id: uid(),
                    name: imgName,
                    label: 'Image',
                    type: 'image',
                    x: Math.max(0, Math.min(100, x - 15)),
                    y: Math.max(0, Math.min(100, y - 15)),
                    w: 30,
                    h: 30,
                    style: {
                      fontFamily: defaultFont,
                      fontSize: 18,
                      fontColor: '#111827',
                      textAlign: 'center',
                      verticalAlign: 'middle',
                      fontWeight: defaultFontWeight,
                      fontStyle: 'normal',
                      textDecoration: 'none',
                      lineHeight: 1.2,
                      marginBottom: 8,
                      padding: 0,
                      letterSpacing: 0
                    }
                  };

                  setPlaceholders((s) => [...s, newP]);
                  setSelectedId(newP.id);

                  // set the layout background image? No — instead store image URL as a sample style.placeholderImage via style.backgroundImage
                  // We want layout to carry the placeholder; store the dropped URL into the placeholder style so designers can see it.
                  setTimeout(() => {
                    setPlaceholders((s) => s.map((pp) => pp.id === newP.id ? { ...pp, style: { ...pp.style, backgroundImage: url } } : pp));
                  }, 50);
                } catch (err) {
                  console.error(err);
                  alert('Error uploading dropped image');
                }
              }
            }}
          >
            {placeholders.map((p) => (
              <div
                key={p.id}
                style={{ position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, height: `${p.h}%`, boxSizing: 'border-box', border: selectedId === p.id ? '2px dashed #4F46E5' : '1px solid rgba(0,0,0,0.1)', background: p.type === 'image' ? '#f3f4f6' : 'transparent', padding: 6, overflow: 'hidden', cursor: 'move' }}
                onMouseDown={(e) => onMouseDownPlaceholder(e, p.id)}
                onClick={(e) => { e.stopPropagation(); setSelectedId(p.id); }}
              >
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: p.style.textAlign as any }}>
                  {p.type === 'image' ? (
                    // show dropped image if present in style.backgroundImage, else placeholder label
                    p.style && (p.style as any).backgroundImage ? (
                      <img src={(p.style as any).backgroundImage} alt={p.label} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">[image]</div>
                    )
                  ) : (
                    <div style={{ fontFamily: p.style.fontFamily as any, fontSize: `${p.style.fontSize}px`, color: p.style.fontColor }}>{p.label}</div>
                  )}
                </div>

                {/* resize handle */}
                <div
                  onMouseDown={(e) => onMouseDownResize(e, p.id)}
                  style={{ position: 'absolute', right: 2, bottom: 2, width: 12, height: 12, background: '#111827', borderRadius: 2, cursor: 'nwse-resize' }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
