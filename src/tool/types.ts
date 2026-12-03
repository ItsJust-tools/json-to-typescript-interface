import type { RootKind, ReadonlyMode } from './generate';

export interface HistoryEntry {
  /** Short human readable description of the last generated output. */
  text: string;
  /** ISO timestamp when the entry was saved. */
  createdAt: string;
}

export interface ToolState {
  /** Raw JSON input typed by the user. */
  json: string;
  /** Name of the generated root type. */
  rootName: string;
  /** Root declaration style: interface or type alias. */
  rootKind: RootKind;
  /** Apply `readonly` to every property. */
  readonlyMode: ReadonlyMode;
  /** Append `| null` to every non-null property. */
  nullable: boolean;
  /** Saved generation history, newest first. */
  history: HistoryEntry[];
}

export const MAX_HISTORY = 20;

export interface SamplePreset {
  label: string;
  code: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    label: 'Profile',
    code: [
      '{',
      '  "id": 42,',
      '  "name": "Ada Lovelace",',
      '  "active": true,',
      '  "email": null,',
      '  "tags": ["math", "engineering"],',
      '  "address": {',
      '    "street": "12 Analytical Way",',
      '    "city": "London"',
      '  },',
      '  "settings": {',
      '    "theme": "dark",',
      '    "notifications": true',
      '  }',
      '}',
    ].join('\n'),
  },
  {
    label: 'Order',
    code: [
      '{',
      '  "order_id": 1001,',
      '  "items": [',
      '    { "sku": "A-1", "qty": 2, "price": 19.99 },',
      '    { "sku": "B-2", "qty": 1, "price": 5.5 }',
      '  ],',
      '  "customer": { "name": "Grace Hopper" },',
      '  "shipped_at": null',
      '}',
    ].join('\n'),
  },
  {
    label: 'List',
    code: '["ping", "pong"]',
  },
  {
    label: 'Empty object',
    code: '{}',
  },
];

export const DEFAULT_STATE: ToolState = {
  json: SAMPLE_PRESETS[0]?.code ?? '{}',
  rootName: 'User',
  rootKind: 'interface',
  readonlyMode: 'none',
  nullable: false,
  history: [],
};
