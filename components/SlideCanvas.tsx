"use client";

import React from 'react';
import { LayoutConfig } from '../types';

interface Props {
  layouts: LayoutConfig[];
  values?: Record<string,string>;
}

const selectionKey = 'ppt:selectedLayout';
const dataKey = 'ppt:formData';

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

function renderFormattedText(val: string, css: React.CSSProperties) {
  if (!val) return null;
  const lines = val.split('\n');

  return (
    <div style={{ ...css, display: 'flex', flexDirection: 'column', width: '100%' }}>
      {lines.map((line, idx) => {
        const normalizedLine = line.replace(/\t/g, '  ');
        const leadingSpaces = normalizedLine.match(/^\s*/)?.[0].length || 0;
        const indentLevel = Math.floor(leadingSpaces / 2);
        const trimmed = normalizedLine.trim();

        const unorderedMatch = trimmed.match(/^([-*•◦▪])\s+(.*)$/);
        const orderedMatch = trimmed.match(/^(\d+)[\.\)]\s+(.*)$/);

        const paddingLeft = `${indentLevel * 16}px`;

        if (unorderedMatch) {
          return (
            <div key={idx} style={{ paddingLeft, display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <span style={{ flexShrink: 0 }}>•</span>
              <span>{unorderedMatch[2]}</span>
            </div>
          );
        } else if (orderedMatch) {
          return (
            <div key={idx} style={{ paddingLeft, display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <span style={{ flexShrink: 0 }}>{orderedMatch[1]}.</span>
              <span>{orderedMatch[2]}</span>
            </div>
          );
        } else {
          return (
            <div key={idx} style={{ paddingLeft, minHeight: '1.2em' }}>
              {trimmed || '\u00A0'}
            </div>
          );
        }
      })}
    </div>
  );
}

export default function SlideCanvas({ layouts, values: providedValues }: Props) {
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

  // if providedValues passed in (from DeckEditor), prefer them and overwrite session values
  React.useEffect(() => {
    if (providedValues) setValues(providedValues);
  }, [providedValues]);

  const layout = layouts.find((l) => l.id === selected) ?? layouts[0] ?? null;

  return (
    <div className="w-full flex justify-center">
      <div className="relative" style={{ width: '100%', maxWidth: 960 }}>
        {/* Responsive 16:9 frame: use padding-top trick */}
        <div className="slide-frame" style={{ position: 'relative', width: '100%', paddingTop: `${(9 / 16) * 100}%` }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: layout?.backgroundImage ? `url(${layout.backgroundImage})` : undefined, backgroundSize: layout?.backgroundImage ? 'cover' : undefined, backgroundPosition: layout?.backgroundImage ? 'center' : undefined }} className="p-6 flex flex-col">
            {!layout && <div className="text-sm text-gray-500">No layout selected</div>}

            {layout && (
              <div className="h-full w-full relative">
                {layout.fields.map((field) => {
                  const isInputField = field.isInput !== false;
                  const val = isInputField ? (values[field.name] ?? '') : (values[field.name] ?? field.defaultText ?? field.label ?? '');
                  const style = layout.styles?.[field.name] || (field.style as any) || {};

                  const css: React.CSSProperties = {
                    fontFamily: style?.fontFamily ?? 'Inter, system-ui, sans-serif',
                    fontSize: style ? `${style.fontSize}px` : undefined,
                    color: style?.fontColor ?? undefined,
                    textAlign: style?.textAlign as any,
                    fontWeight: style?.fontWeight as any,
                    fontStyle: style?.fontStyle as any,
                    textDecoration: style?.textDecoration as any,
                    lineHeight: style?.lineHeight?.toString() ?? undefined,
                    marginBottom: style ? `${style.marginBottom}px` : undefined,
                    padding: style ? `${style.padding}px` : undefined,
                    letterSpacing: style ? `${style.letterSpacing}px` : undefined
                  };

                  // If layout has explicit coordinates, render absolutely positioned
                  if (typeof (field as any).x === 'number') {
                    const left = (field as any).x;
                    const top = (field as any).y;
                    const width = (field as any).w;
                    const height = (field as any).h;

                    const vAlign = (field as any).style?.verticalAlign ?? (style as any)?.verticalAlign ?? 'middle';
                    const alignItems = vAlign === 'top' ? 'flex-start' : vAlign === 'bottom' ? 'flex-end' : 'center';

                    if (field.type === 'image') {
                      return (
                        <div key={field.name} style={{ position: 'absolute', left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}>
                          {val ? (
                            <img src={val} alt={field.label} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }} />
                          ) : (
                            <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">No image</div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div key={field.name} style={{ position: 'absolute', left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, overflow: 'hidden' }}>
                        <div style={{ display: 'flex', alignItems, justifyContent: style?.textAlign as any, width: '100%', height: '100%' }}>
                          {val ? (
                            renderFormattedText(val, css)
                          ) : (
                            <div style={{ ...css }}>
                              <span className="text-gray-400">{field.label}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  // fallback: flow layout
                  if (field.type === 'image') {
                    return (
                      <div key={field.name} style={{ marginBottom: css.marginBottom }}>
                        {val ? (
                          // image covers width by default
                          <img src={val} alt={field.label} style={{ width: '100%', height: 'auto', borderRadius: 6 }} />
                        ) : (
                          <div className="w-full h-40 bg-gray-100 flex items-center justify-center text-gray-400">No image</div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={field.name} style={{ marginBottom: css.marginBottom }}>
                      {val ? (
                        renderFormattedText(val, css)
                      ) : (
                        <div style={css as React.CSSProperties}>
                          <span className="text-gray-400">{field.label}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
