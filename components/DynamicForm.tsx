"use client";

import React from 'react';
import { LayoutConfig, FieldDefinition } from '../types';

interface Props {
  layouts: LayoutConfig[];
}

// Simple in-memory selection: which layout is chosen is stored here for the form and canvas to read via a small event bus.
// For a production app this would be replaced by context or a global store; keeping this local for clarity.

const selectionKey = 'ppt:selectedLayout';
const dataKey = 'ppt:formData';

function setSelectedLayout(id: string | null) {
  if (id) sessionStorage.setItem(selectionKey, id);
  else sessionStorage.removeItem(selectionKey);
  window.dispatchEvent(new Event('ppt:selectionChange'));
}

function setFormData(data: Record<string, string>) {
  sessionStorage.setItem(dataKey, JSON.stringify(data));
  window.dispatchEvent(new Event('ppt:formDataChange'));
}

function getSelectedLayout() {
  return sessionStorage.getItem(selectionKey);
}

function getFormData(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(dataKey) || '{}');
  } catch {
    return {};
  }
}

export default function DynamicForm({ layouts }: Props) {
  const [selected, setSelected] = React.useState<string | null>(null);
  const [values, setValues] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const id = getSelectedLayout() ?? layouts[0]?.id ?? null;
    setSelected(id);
  }, [layouts]);

  React.useEffect(() => {
    const h = () => setSelected(getSelectedLayout());
    window.addEventListener('ppt:selectionChange', h);
    return () => window.removeEventListener('ppt:selectionChange', h);
  }, []);

  React.useEffect(() => {
    const onData = () => setValues(getFormData());
    window.addEventListener('ppt:formDataChange', onData);
    return () => window.removeEventListener('ppt:formDataChange', onData);
  }, []);

  React.useEffect(() => {
    // when selected changes, initialize values from session storage if present
    const layout = layouts.find((l) => l.id === selected);
    if (!layout) return;
    const persisted = getFormData();
    const next: Record<string, string> = {};
    layout.fields.forEach((f) => {
      const isFieldInput = f.type !== 'text' && f.isInput !== false;
      if (isFieldInput) next[f.name] = persisted[f.name] ?? '';
    });
    setValues(next);
    setFormData(next);
  }, [selected, layouts]);

  const handleChange = (name: string, val: string) => {
    const next = { ...values, [name]: val };
    setValues(next);
    setFormData(next);
  };

  const layout = layouts.find((l) => l.id === selected);
  return (
    <div>
      <div className="mb-3">
        <label className="block text-sm text-gray-600">Selected Layout</label>
        <select
          className="mt-1 block w-full rounded border p-2"
          value={selected ?? ''}
          onChange={(e) => { setSelected(e.target.value); setSelectedLayout(e.target.value); }}
        >
          {layouts.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {!layout && <div className="text-sm text-gray-500">Choose a layout to edit fields.</div>}

      {layout && (
        <div className="space-y-4">
          {layout.fields.map((f) => {
            const isFieldInput = f.type !== 'text' && f.isInput !== false;
            if (!isFieldInput) return null;
            return (
              <FieldControl key={f.name} field={f} value={values[f.name] ?? ''} onChange={(v) => handleChange(f.name, v)} />
            );
          })}

          <div className="pt-4">
            <button
              className="px-3 py-2 rounded bg-indigo-600 text-white text-sm"
              onClick={() => alert('Export to PPTX is out of scope for this demo.')}
            >
              Export (not implemented)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FieldControl({ field, value, onChange }: { field: FieldDefinition; value: string; onChange: (v: string) => void }) {
  const [uploading, setUploading] = React.useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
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
          onChange(body.url);
        } else {
          alert('Upload failed: ' + (body.error || res.statusText));
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      alert('Upload error');
    } finally {
      setUploading(false);
    }
  };



  if (field.type === 'image') {
    return (
      <div>
        <label className="block text-sm font-medium mb-1">{field.label}</label>
        <div className="flex flex-col gap-2">
          <input
            type="text"
            className="w-full p-2 border rounded"
            placeholder="Image URL or base64"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              className="block w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border file:border-indigo-200 file:text-xs file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              onChange={handleFileChange}
              disabled={uploading}
            />
            {uploading && <span className="text-xs text-indigo-600 animate-pulse">Uploading...</span>}
          </div>
        </div>
      </div>
    );
  }

  // Render both 'text' and 'textarea' as textareas so users can press enter for new lines/lists
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{field.label}</label>
      <textarea
        className="w-full p-2 border rounded text-sm"
        rows={field.type === 'textarea' ? 4 : 2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
