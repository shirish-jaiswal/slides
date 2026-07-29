"use client";

import React from 'react';
import { LayoutConfig } from '../types';
import SlideCanvas from './SlideCanvas';
import SlideFormModal from './SlideFormModal';
import dynamic from 'next/dynamic';

const LayoutEditor = dynamic(() => import('./LayoutEditor'), { ssr: false });

type SlideInstance = {
  id: string;
  layoutId: string;
  values: Record<string, string>;
};

function uid(prefix = 's') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function DeckEditor() {
  const [name, setName] = React.useState('New Presentation');
  const [layouts, setLayouts] = React.useState<LayoutConfig[]>([]);
  const [slides, setSlides] = React.useState<SlideInstance[]>([]);
  const [selectedSlide, setSelectedSlide] = React.useState<string | null>(null);
  
  // Track whether we are creating a new slide or editing an existing one
  const [editingSlideId, setEditingSlideId] = React.useState<string | null>(null);
  const [showFormFor, setShowFormFor] = React.useState<LayoutConfig | null>(null);
  
  const [showLayoutEditor, setShowLayoutEditor] = React.useState(false);
  const [editingLayout, setEditingLayout] = React.useState<LayoutConfig | null>(null);
  const [activeTab, setActiveTab] = React.useState<'slides' | 'layouts'>('slides');

  // Decks management states
  const [savedDecks, setSavedDecks] = React.useState<Array<{ id: string; name: string }>>([]);
  const [currentDeckId, setCurrentDeckId] = React.useState<string | null>(null);

  const fetchLayouts = async () => {
    try {
      const res = await fetch('/api/layouts');
      if (!res.ok) return;
      const body = await res.json();
      setLayouts(body.layouts || []);
    } catch (e) {
      /* handle fetch error if needed */
    }
  };

  const fetchDecks = async () => {
    try {
      const res = await fetch('/api/decks');
      if (!res.ok) return;
      const body = await res.json();
      setSavedDecks(body.decks || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadDeck = async (id: string) => {
    if (!id) {
      handleNewPresentation();
      return;
    }
    try {
      const res = await fetch(`/api/decks?id=${id}`);
      if (!res.ok) {
        alert('Failed to load deck');
        return;
      }
      const data = await res.json();
      setName(data.name || 'Untitled Presentation');
      setSlides(data.slides || []);
      setCurrentDeckId(data.id || id);
      if (data.slides && data.slides.length > 0) {
        setSelectedSlide(data.slides[0].id);
      } else {
        setSelectedSlide(null);
      }
    } catch (err) {
      console.error(err);
      alert('Error loading presentation');
    }
  };

  const saveDeck = async () => {
    if (!name.trim()) {
      alert('Please specify a presentation name');
      return;
    }
    try {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentDeckId || undefined,
          name,
          slides,
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        alert('Save failed: ' + (errBody.error || res.statusText));
        return;
      }
      const result = await res.json();
      setCurrentDeckId(result.id);
      alert('Presentation saved successfully!');
      fetchDecks();
    } catch (err) {
      console.error(err);
      alert('Error saving presentation');
    }
  };

  const deleteDeck = async () => {
    if (!currentDeckId) return;
    if (!window.confirm(`Are you sure you want to delete the saved presentation "${name}"?`)) return;
    try {
      const res = await fetch(`/api/decks?id=${currentDeckId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        alert('Delete failed');
        return;
      }
      alert('Presentation deleted.');
      handleNewPresentation();
      fetchDecks();
    } catch (err) {
      console.error(err);
      alert('Error deleting presentation');
    }
  };

  const handleNewPresentation = () => {
    setName('New Presentation');
    setSlides([]);
    setCurrentDeckId(null);
    setSelectedSlide(null);
  };

  React.useEffect(() => {
    fetchLayouts();
    fetchDecks();
  }, []);

  React.useEffect(() => {
    const h = () => fetchLayouts();
    window.addEventListener('ppt:layoutsChanged', h);
    return () => window.removeEventListener('ppt:layoutsChanged', h);
  }, []);

  // Initiate adding a brand new slide
  const handleAddSlide = (layout: LayoutConfig) => {
    setEditingSlideId(null);
    setActiveTab('slides');
    setShowFormFor(layout);
  };

  // Initiate editing an existing slide
  const handleEditSlide = (slide: SlideInstance) => {
    const layout = layouts.find((l) => l.id === slide.layoutId) ?? null;
    if (!layout) return;
    setEditingSlideId(slide.id);
    setActiveTab('slides');
    setShowFormFor(layout);
  };

  // Handle modal form submission (Create or Update)
  const handleFormSubmit = (values: Record<string, string>, layoutId: string) => {
    if (!showFormFor) return;

    if (editingSlideId) {
      // Update existing slide
      setSlides((prev) =>
        prev.map((s) => (s.id === editingSlideId ? { ...s, layoutId, values } : s))
      );
      setSelectedSlide(editingSlideId);
    } else {
      // Create new slide
      const id = uid();
      const slide: SlideInstance = { id, layoutId, values };
      setSlides((s) => [...s, slide]);
      setSelectedSlide(id);
    }

    setActiveTab('slides');
    setShowFormFor(null);
    setEditingSlideId(null);
  };

  const removeSlide = (id: string) => {
    setSlides((prev) => prev.filter((x) => x.id !== id));
    if (selectedSlide === id) {
      setSelectedSlide(null);
    }
  };

  const currentSlide = slides.find((s) => s.id === selectedSlide) ?? slides[0] ?? null;
  const currentLayout = layouts.find((l) => l.id === currentSlide?.layoutId) ?? null;

  const deleteLayout = async (layout: LayoutConfig) => {
    if (!window.confirm(`Delete layout "${layout.name}"?`)) return;
    try {
      const res = await fetch('/api/save-layout', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: layout.id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        alert('Delete failed: ' + (body.error || res.statusText));
        return;
      }
      await fetchLayouts();
      if (currentLayout?.id === layout.id) {
        setSelectedSlide(null);
      }
    } catch (err) {
      console.error(err);
      alert('Delete layout failed');
    }
  };

  const duplicateLayout = async (layout: LayoutConfig) => {
    const baseId = layout.id.replace(/-copy-\d+$/, '').replace(/-copy$/, '');
    let nextId = `${baseId}-copy`;
    let count = 1;
    while (layouts.some((l) => l.id === nextId)) {
      count++;
      nextId = `${baseId}-copy-${count}`;
    }
 
    const newLayout = {
      id: nextId,
      name: `${layout.name} (Copy)`,
      description: layout.description || '',
      fields: layout.fields || [],
      styles: layout.styles || {},
      backgroundImage: layout.backgroundImage || ''
    };
 
    try {
      const res = await fetch('/api/save-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLayout),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        alert('Duplicate failed: ' + (body.error || res.statusText));
        return;
      }
      await fetchLayouts();
    } catch (err) {
      console.error(err);
      alert('Duplicate layout failed');
    }
  };

  async function exportPptx() {
    try {
      const res = await fetch('/api/export-pptx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: name, slides, layouts })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(name || 'presentation').replace(/\s+/g, '-').toLowerCase()}.pptx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Export failed');
    }
  }

  return (
    <div className="grid grid-cols-12 gap-6 p-4">
      {/* Sidebar Controls */}
      <div className="col-span-3 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex gap-2">
          <button
            className={`px-3 py-1 rounded text-sm font-medium ${
              activeTab === 'slides' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
            onClick={() => setActiveTab('slides')}
          >
            Slides
          </button>
          <button
            className={`px-3 py-1 rounded text-sm font-medium ${
              activeTab === 'layouts' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
            onClick={() => setActiveTab('layouts')}
          >
            Slide Layouts
          </button>
        </div>

        {/* Presentation Metadata and Saved Decks */}
        <div className="space-y-3 bg-indigo-50/50 p-3 rounded-lg border border-indigo-100">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-indigo-900 uppercase tracking-wider">Saved Presentations</label>
            <button
              className="text-[10px] bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-0.5 rounded font-medium shadow-sm transition"
              onClick={handleNewPresentation}
            >
              + New
            </button>
          </div>
          <select
            className="block w-full rounded border border-gray-300 p-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={currentDeckId ?? ''}
            onChange={(e) => loadDeck(e.target.value)}
          >
            <option value="">-- Choose or Start New --</option>
            {savedDecks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-gray-600 font-medium">Presentation Name</label>
          <input
            className="mt-1 block w-full rounded border border-gray-300 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex gap-2 mt-2">
            <button
              className="flex-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded transition shadow-sm"
              onClick={saveDeck}
            >
              Save Deck
            </button>
            {currentDeckId && (
              <button
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 font-medium text-xs rounded transition"
                onClick={deleteDeck}
              >
                Delete Deck
              </button>
            )}
          </div>
        </div>

        {/* Slides Tab Panel */}
        {activeTab === 'slides' ? (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-gray-800">Slides</span>
              <button
                className="px-2 py-1 rounded bg-indigo-600 text-white text-xs disabled:opacity-50"
                disabled={layouts.length === 0}
                onClick={() => {
                  if (layouts[0]) handleAddSlide(layouts[0]);
                }}
              >
                + Add Slide
              </button>
            </div>

            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {slides.map((s, idx) => {
                const layout = layouts.find((l) => l.id === s.layoutId);
                const isSelected = s.id === (selectedSlide ?? slides[0]?.id);

                return (
                  <div
                    key={s.id}
                    className={`border rounded p-3 bg-white cursor-pointer transition ${
                      isSelected ? 'ring-2 ring-indigo-500 border-transparent' : 'hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedSlide(s.id)}
                  >
                    <div className="font-medium text-sm text-gray-900">
                      {layout?.name ?? s.layoutId}
                    </div>
                    <div className="text-xs text-gray-500 mb-2">
                      {Object.keys(s.values).length} fields filled
                    </div>
                    <div className="flex flex-wrap gap-1 text-xs">
                      <button
                        className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditSlide(s);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          const dup = { ...s, id: uid() };
                          setSlides((cur) => {
                            const copy = [...cur];
                            copy.splice(idx + 1, 0, dup);
                            return copy;
                          });
                        }}
                      >
                        Duplicate
                      </button>
                      <button
                        className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 disabled:opacity-30"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlides((cur) => {
                            if (idx <= 0) return cur;
                            const copy = [...cur];
                            const [item] = copy.splice(idx, 1);
                            copy.splice(idx - 1, 0, item);
                            return copy;
                          });
                        }}
                      >
                        Up
                      </button>
                      <button
                        className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 disabled:opacity-30"
                        disabled={idx === slides.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlides((cur) => {
                            if (idx >= cur.length - 1) return cur;
                            const copy = [...cur];
                            const [item] = copy.splice(idx, 1);
                            copy.splice(idx + 1, 0, item);
                            return copy;
                          });
                        }}
                      >
                        Down
                      </button>
                      <button
                        className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded ml-auto"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSlide(s.id);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {slides.length === 0 && (
                <p className="text-xs text-gray-400 py-4 text-center border border-dashed rounded">
                  No slides added yet.
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Layouts Tab Panel */
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-gray-800">Available Layouts</span>
              <button
                className="px-2 py-1 rounded bg-green-600 text-white text-xs"
                onClick={() => {
                  setShowLayoutEditor(true);
                  setEditingLayout(null);
                }}
              >
                + New Layout
              </button>
            </div>

            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {layouts.map((l) => (
                <div key={l.id} className="border rounded p-3 bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-medium text-sm text-gray-900">{l.name}</div>
                      {l.description && (
                        <div className="text-xs text-gray-500">{l.description}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      className="px-2 py-1 bg-indigo-600 text-white rounded"
                      onClick={() => handleAddSlide(l)}
                    >
                      Use
                    </button>
                    <button
                      className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                      onClick={() => {
                        setShowLayoutEditor(true);
                        setEditingLayout(l);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                      onClick={() => duplicateLayout(l)}
                    >
                      Duplicate
                    </button>
                    <button
                      className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded"
                      onClick={() => deleteLayout(l)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Global Actions */}
        <div className="pt-2 border-t">
          <button
            className="w-full px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded shadow-sm"
            onClick={exportPptx}
          >
            Export All PPTX
          </button>
        </div>
      </div>

      {/* Main Preview Area */}
      <div className="col-span-9 bg-gray-50 p-6 rounded-lg border">
        <div className="mb-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">Slide Preview</h2>
          <div className="text-sm text-gray-500">
            Slide{' '}
            {currentSlide
              ? slides.findIndex((s) => s.id === currentSlide.id) + 1
              : 0}{' '}
            / {slides.length}
          </div>
        </div>

        {currentSlide && currentLayout ? (
          <SlideCanvas layouts={[currentLayout]} values={currentSlide.values} />
        ) : (
          <div className="h-64 flex items-center justify-center border border-dashed rounded text-sm text-gray-400">
            No slide selected or matching layout found
          </div>
        )}
      </div>

      {/* Modals */}
      {showFormFor && (
        <SlideFormModal
          layout={showFormFor}
         layouts={layouts}
         initialValues={
           editingSlideId
             ? slides.find((s) => s.id === editingSlideId)?.values
             : undefined
         }
         onClose={() => {
           setShowFormFor(null);
           setEditingSlideId(null);
         }}
         onSubmit={handleFormSubmit}
       />
      )}

      {showLayoutEditor && (
        <LayoutEditor
          initialLayout={editingLayout}
          onClose={() => {
            setShowLayoutEditor(false);
            setEditingLayout(null);
            setTimeout(() => fetchLayouts(), 200);
          }}
        />
      )}
    </div>
  );
}