'use client';

import React from 'react';
import { ROOT_KIND_OPTIONS, READONLY_OPTIONS } from '../ui-shared';
import { SAMPLE_PRESETS, type ToolState } from '../types';

interface ToolbarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onClear: () => void;
  onCopy?: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ state, onChange, onClear, onCopy }) => {
  const [presetOpen, setPresetOpen] = React.useState(false);
  const presetRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!presetOpen) return;
    const onDown = (e: MouseEvent) => {
      if (presetRef.current && !presetRef.current.contains(e.target as Node)) {
        setPresetOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [presetOpen]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Generator controls"
      >
        <div className="relative" ref={presetRef}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={presetOpen}
            aria-label="Sample presets"
            data-testid="btn-presets"
            onClick={() => setPresetOpen((open) => !open)}
            className="min-h-[2.75rem] rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Samples ▾
          </button>
          {presetOpen ? (
            <div
              role="menu"
              aria-label="Sample presets"
              data-testid="presets-menu"
              className="absolute left-0 top-full z-10 mt-1 w-44 rounded-md border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-900"
            >
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  role="menuitem"
                  data-testid={`preset-${preset.label.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => {
                    onChange({ ...state, json: preset.code });
                    setPresetOpen(false);
                  }}
                  className="block w-full px-3 py-2 text-left text-xs text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <label className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300">
          Root name
          <input
            type="text"
            value={state.rootName}
            onChange={(e) => onChange({ ...state, rootName: e.target.value })}
            data-testid="input-root-name"
            placeholder="Root"
            className="min-h-[2.75rem] w-28 rounded-md border border-gray-300 bg-white px-2 font-mono text-xs text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            aria-label="Root type name"
          />
        </label>

        <div className="flex gap-1" role="group" aria-label="Root declaration style">
          {ROOT_KIND_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={state.rootKind === option.value}
              data-testid={`btn-kind-${option.value}`}
              title={option.hint}
              onClick={() => onChange({ ...state, rootKind: option.value })}
              className={`min-h-[2.75rem] rounded-md border px-3 text-xs font-medium ${
                state.rootKind === option.value
                  ? 'border-violet-500 bg-violet-50 text-violet-800 dark:bg-violet-900/40 dark:text-violet-100'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <label className="flex min-h-[2.75rem] items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300">
          Readonly
          <select
            data-testid="select-readonly"
            value={state.readonlyMode}
            onChange={(e) =>
              onChange({
                ...state,
                readonlyMode: e.target.value as ToolState['readonlyMode'],
              })
            }
            aria-label="Apply readonly modifier"
            className="min-h-[2.75rem] rounded-md border border-gray-300 bg-white px-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            {READONLY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={state.nullable}
            onChange={(e) => onChange({ ...state, nullable: e.target.checked })}
            data-testid="check-nullable"
            aria-label="Add nullable modifier"
            className="h-5 w-5 min-h-[2rem] min-w-[2rem] cursor-pointer rounded border-gray-300 align-middle"
          />
          Nullable
        </label>

        <button
          type="button"
          onClick={onCopy}
          data-testid="btn-copy-result"
          className="min-h-[2.75rem] rounded-md bg-violet-700 px-4 text-xs font-medium text-white hover:bg-violet-800"
        >
          Copy output
        </button>
        <button
          type="button"
          onClick={onClear}
          data-testid="btn-clear"
          className="min-h-[2.75rem] rounded-md bg-gray-100 px-3 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          Clear
        </button>
      </div>
    </div>
  );
};
