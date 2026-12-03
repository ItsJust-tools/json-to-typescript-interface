'use client';

import React from 'react';
import { generateTypeScript } from '../generate';
import { optionsForState } from '../summary';
import type { ToolState } from '../types';

interface CanvasProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onSaveHistory?: (text: string) => void;
}

const inputClass =
  'mt-1 w-full min-h-[12rem] rounded-md border border-gray-300 bg-white px-3 py-2 font-mono text-sm text-gray-900 focus:border-violet-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

function CopyButton({ value, testid }: { value: string; testid?: string }) {
  const [copied, setCopied] = React.useState(false);
  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable; ignore
    }
  }, [value]);
  return (
    <button
      type="button"
      onClick={handleCopy}
      data-testid={testid}
      aria-label="Copy generated TypeScript"
      className="min-h-[2.25rem] min-w-[2.25rem] text-xs px-2 py-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

export const Canvas: React.FC<CanvasProps> = ({ state, onChange, onSaveHistory }) => {
  const result = React.useMemo(
    () => generateTypeScript(state.json, optionsForState(state)),
    [state]
  );

  return (
    <div
      className="p-4 w-full max-w-full space-y-4 overflow-y-auto h-full"
      data-testid="generator-canvas"
    >
      <div className="grid gap-4 lg:grid-cols-2 min-h-0">
        <div className="min-h-0 flex flex-col">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
            JSON input
            <textarea
              value={state.json}
              onChange={(e) => onChange({ ...state, json: e.target.value })}
              data-testid="json-input"
              rows={10}
              spellCheck={false}
              className={inputClass}
              aria-label="JSON input"
            />
          </label>
        </div>

        <div className="min-h-0 flex flex-col rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-3 py-2 dark:border-gray-800">
            <span className="text-[10px] uppercase tracking-widest text-gray-600 dark:text-gray-300">
              Generated TypeScript
            </span>
            {result.error ? null : <CopyButton value={result.code ?? ''} testid="copy-output" />}
          </div>
          <div className="flex-1 overflow-auto p-3">
            {result.error ? (
              <p
                role="alert"
                data-testid="generation-error"
                className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-900/40 dark:text-red-200"
              >
                {result.error}
              </p>
            ) : (
              <pre
                data-testid="generated-output"
                className="font-mono text-xs leading-relaxed whitespace-pre text-gray-800 dark:text-gray-200"
              >
                {result.code}
              </pre>
            )}
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
          History
        </h3>
        {state.history.length === 0 ? (
          <p className="text-xs text-gray-600 dark:text-gray-300" data-testid="history-empty">
            No saved generations yet.
          </p>
        ) : (
          <ul className="space-y-1" data-testid="history-list">
            {state.history.map((entry, i) => (
              <li
                key={`${entry.createdAt}-${i}`}
                className="rounded-md border border-gray-200 px-3 py-1.5 text-xs dark:border-gray-800"
              >
                <span className="text-gray-700 dark:text-gray-300">{entry.text}</span>
              </li>
            ))}
          </ul>
        )}
        {!result.error && (
          <button
            type="button"
            data-testid="btn-save-history"
            onClick={() =>
              onSaveHistory?.(
                `Generated ${result.typeCount} type${result.typeCount === 1 ? '' : 's'} for ${
                  state.rootName || 'Root'
                }`
              )
            }
            className="mt-2 min-h-[2.25rem] rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Save to history
          </button>
        )}
      </div>

      <p className="text-center text-xs text-gray-600 dark:text-gray-300">
        All generation runs locally in your browser; nothing is uploaded.
      </p>
    </div>
  );
};
