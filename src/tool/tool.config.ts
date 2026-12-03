import { SHORTCUT_GROUPS } from './ui-shared';

export const toolConfig = {
  id: 'json-to-typescript-interface',
  name: 'JSON to TypeScript Interface',
  category: 'Developer',
  description:
    'Paste JSON and instantly generate clean, nested TypeScript interfaces (or type aliases) with optional renaming, readonly modifiers, and copy-to-clipboard export.',
  version: '1.0.0',
  exportFormats: ['png', 'jpeg', 'webp', 'pdf'] as import('@itsjust/core').ExportFormat[],
  features: {
    export: true,
    autoSave: true,
    undoRedo: true,
    statusBar: true,
    darkMode: true,
    sidebar: true,
  },
  theme: {
    brand: 'JSON to TypeScript Interface',
  },
  shortcuts: SHORTCUT_GROUPS,
};

export default toolConfig;
