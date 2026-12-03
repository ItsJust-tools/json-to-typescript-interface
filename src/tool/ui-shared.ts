import { DEFAULT_STATE, type ToolState } from './types';
import type { RootKind, ReadonlyMode } from './generate';
import type { ShortcutGroup } from '@itsjust/core';

export const ROOT_KIND_OPTIONS: { value: RootKind; label: string; hint: string }[] = [
  { value: 'interface', label: 'interface', hint: 'named object type' },
  { value: 'type', label: 'type alias', hint: 'export type Root = {...}' },
];

export const READONLY_OPTIONS: { value: ReadonlyMode; label: string; hint: string }[] = [
  { value: 'none', label: 'No', hint: 'mutable properties' },
  { value: 'all', label: 'Yes', hint: 'readonly on every property' },
];

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  { title: 'Generation', shortcuts: [{ keys: 'I', label: 'Toggle interface / type alias' }] },
  { title: 'Editing', shortcuts: [{ keys: 'R', label: 'Toggle readonly properties' }] },
  { title: 'Output', shortcuts: [{ keys: 'C', label: 'Copy generated TypeScript' }] },
];

export function isState(value: unknown): value is ToolState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<ToolState>;
  return (
    typeof v.json === 'string' && typeof v.rootName === 'string' && DEFAULT_STATE !== undefined
  );
}
