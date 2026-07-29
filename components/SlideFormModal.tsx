"use client";

import React from 'react';
import DynamicForm from './DynamicForm';
import { LayoutConfig } from '../types';

interface SlideFormModalProps {
  layout: LayoutConfig;
  layouts: LayoutConfig[];
  initialValues?: Record<string, string>;
  onClose: () => void;
  onSubmit: (values: Record<string, string>, layoutId: string) => void;
}

export default function SlideFormModal({
  layout,
  layouts,
  initialValues,
  onClose,
  onSubmit,
}: SlideFormModalProps) {
  const isEditing = Boolean(initialValues);

  // Initialize selected layout and form data in sessionStorage before DynamicForm mounts
  React.useEffect(() => {
    try {
      sessionStorage.setItem('ppt:selectedLayout', layout.id);
      if (initialValues) {
        sessionStorage.setItem('ppt:formData', JSON.stringify(initialValues));
      } else {
        sessionStorage.setItem('ppt:formData', JSON.stringify({}));
      }
    } catch {}

    window.dispatchEvent(new Event('ppt:selectionChange'));
    window.dispatchEvent(new Event('ppt:formDataChange'));

    // Cleanup session storage on modal close/unmount
    return () => {
      try {
        sessionStorage.removeItem('ppt:formData');
      } catch {}
    };
  }, [layout.id, initialValues]);

  const handleFormSubmit = () => {
    try {
      const data = JSON.parse(sessionStorage.getItem('ppt:formData') || '{}');
      const layoutId = sessionStorage.getItem('ppt:selectedLayout') || layout.id;
      onSubmit(data, layoutId);
    } catch (e) {
      onSubmit({}, layout.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className="relative bg-white rounded-lg shadow-xl w-full max-w-3xl p-6 overflow-hidden flex flex-col"
        style={{ maxHeight: '85vh' }}
      >
        <div className="flex justify-between items-center pb-3 border-b mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            {isEditing ? 'Edit Slide' : 'Add Slide'}: {layout.name}
          </h3>
          <button
            className="text-gray-400 hover:text-gray-600 font-bold p-1"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="overflow-y-auto pr-1 flex-1 space-y-4">
          <DynamicForm layouts={layouts} />
        </div>

        {/* Modal Actions */}
        <div className="pt-4 mt-4 border-t flex justify-end gap-2">
          <button
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-sm font-medium"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-medium shadow-sm"
            onClick={handleFormSubmit}
          >
            {isEditing ? 'Save Changes' : 'Add Slide'}
          </button>
        </div>
      </div>
    </div>
  );
}