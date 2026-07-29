"use client";

import React from 'react';
import { LayoutConfig } from '../types';
import dynamic from 'next/dynamic';

// LayoutEditor is client-side only and moderately large; import lazily
const LayoutEditor = dynamic(() => import('./LayoutEditor'), { ssr: false });

interface Props {
  layouts: LayoutConfig[];
}

export default function LayoutSelector({ layouts }: Props) {
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [showEditor, setShowEditor] = React.useState(false);
  const [clientLayouts, setClientLayouts] = React.useState<LayoutConfig[]>(layouts);

  const fetchLayouts = React.useCallback(async () => {
    try {
      const res = await fetch('/api/layouts');
      if (!res.ok) return;
      const body = await res.json();
      if (body?.layouts) setClientLayouts(body.layouts);
    } catch (e) {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    // initialize
    setClientLayouts(layouts);
  }, [layouts]);

  React.useEffect(() => {
    // Initialize selection from sessionStorage when running in the browser and when layouts are available
    try {
      const stored = sessionStorage.getItem('ppt:selectedLayout');
      if (stored && clientLayouts.find((l) => l.id === stored)) {
        setSelectedId(stored);
        return;
      }
    } catch {}

    if (clientLayouts[0]) {
      setSelectedId((prev) => {
        if (prev === null || !clientLayouts.find((l) => l.id === prev)) {
          try { sessionStorage.setItem('ppt:selectedLayout', clientLayouts[0].id); } catch {}
          return clientLayouts[0].id;
        }
        return prev;
      });
    }
  }, [clientLayouts]);

  React.useEffect(() => {
    const onLayoutsChanged = () => fetchLayouts();
    window.addEventListener('ppt:layoutsChanged', onLayoutsChanged as EventListener);
    return () => window.removeEventListener('ppt:layoutsChanged', onLayoutsChanged as EventListener);
  }, [fetchLayouts]);

    React.useEffect(() => {
      // When layouts update (hot-change from server), reset selected if missing
      const stored = (() => { try { return sessionStorage.getItem('ppt:selectedLayout'); } catch { return null; } })();
      if (stored && clientLayouts.find((l) => l.id === stored)) {
        setSelectedId(stored);
      } else if (selectedId === null && clientLayouts[0]) {
        setSelectedId(clientLayouts[0].id);
        try { sessionStorage.setItem('ppt:selectedLayout', clientLayouts[0].id); } catch {}
      } else if (selectedId && !clientLayouts.find((l) => l.id === selectedId)) {
        setSelectedId(clientLayouts[0]?.id ?? null);
        try { if (clientLayouts[0]) sessionStorage.setItem('ppt:selectedLayout', clientLayouts[0].id); } catch {}
      }
    }, [clientLayouts]);

    return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-semibold">Layouts</div>
        <div>
          <button className="px-2 py-1 rounded bg-green-600 text-white text-sm" onClick={() => setShowEditor(true)}>Add Layout</button>
        </div>
      </div>

      {clientLayouts.length === 0 && (
        <div className="text-sm text-gray-500">No layouts found. Add /data/slides.xlsx and refresh.</div>
      )}

      {clientLayouts.map((layout) => (
        <div
          key={layout.id}
          className={`border rounded p-3 bg-white cursor-pointer hover:shadow ${selectedId === layout.id ? 'ring-2 ring-indigo-300' : ''}`}
          onClick={() => { try { sessionStorage.setItem('ppt:selectedLayout', layout.id); } catch {} ; window.dispatchEvent(new Event('ppt:selectionChange')); setSelectedId(layout.id); }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); try { sessionStorage.setItem('ppt:selectedLayout', layout.id); } catch {} ; window.dispatchEvent(new Event('ppt:selectionChange')); setSelectedId(layout.id); } }}
          role="button"
          tabIndex={0}
        >
          <div className="font-semibold">{layout.name}</div>
          <div className="text-sm text-gray-500">{layout.description}</div>
          <div className="text-xs text-gray-400 mt-2">Fields: {layout.fields.map((f) => f.name).join(', ')}</div>
        </div>
      ))}

      <div className="mt-4 text-sm text-gray-600">Selected: {selectedId ?? '—'}</div>

      {showEditor ? <LayoutEditor onClose={() => { setShowEditor(false); /* refresh after editor closed in case of save */ setTimeout(() => fetchLayouts(), 200); }} /> : null}
    </div>
  );
}
