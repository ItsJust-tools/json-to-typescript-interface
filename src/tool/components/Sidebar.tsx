'use client';

import React from 'react';
import type { ToolState } from '../types';

interface SidebarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ state }) => {
  return (
    <div className="p-4 space-y-6 text-sm overflow-y-auto h-full" data-testid="generator-sidebar">
      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">How it works</h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>Paste JSON on the left — types generate live.</li>
          <li>Nested objects become their own exported interfaces.</li>
          <li>Array elements are inferred; shared sub-objects are deduplicated.</li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Settings</h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>
            Root name: <span data-testid="sidebar-root-name">{state.rootName || 'Root'}</span>
          </li>
          <li>
            Root style: <span data-testid="sidebar-root-kind">{state.rootKind}</span>
          </li>
          <li>
            Readonly: <span data-testid="sidebar-readonly">{state.readonlyMode}</span>
          </li>
          <li>
            Nullable: <span data-testid="sidebar-nullable">{state.nullable ? 'on' : 'off'}</span>
          </li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Keyboard shortcuts</h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>
            <kbd>I</kbd> — Toggle interface / type alias
          </li>
          <li>
            <kbd>R</kbd> — Toggle readonly
          </li>
          <li>
            <kbd>C</kbd> — Copy generated TypeScript
          </li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Share</h3>
        <p className="text-xs text-gray-600 dark:text-gray-300">
          Use the toolbar share button to create a URL containing the current input and settings;
          open it to restore this tool state.
        </p>
      </div>
    </div>
  );
};
