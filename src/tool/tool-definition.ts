import type { Tool, DeserializeResult } from '@itsjust/core';
import toolConfig from './tool.config';
import { DEFAULT_STATE, MAX_HISTORY, type HistoryEntry, type ToolState } from './types';
import type { RootKind, ReadonlyMode } from './generate';

const VALID_ROOT_KINDS: RootKind[] = ['interface', 'type'];
const VALID_READONLY_MODES: ReadonlyMode[] = ['none', 'all'];

/** Serialize tool state into a compact JSON string for share/import. */
export function serializeState(state: ToolState): string {
  return JSON.stringify({
    json: state.json,
    rootName: state.rootName,
    rootKind: state.rootKind,
    readonlyMode: state.readonlyMode,
    nullable: state.nullable,
    history: state.history,
  });
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function boolOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function validHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (entry): entry is HistoryEntry =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as HistoryEntry).text === 'string' &&
        typeof (entry as HistoryEntry).createdAt === 'string'
    )
    .slice(0, MAX_HISTORY);
}

/** Validate and recover tool state from an arbitrary payload. */
export function deserializeState(data: unknown): DeserializeResult<ToolState> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return {
      success: false,
      error: 'Invalid data format: expected JSON-to-TypeScript state object',
    };
  }
  const v = data as Record<string, unknown>;
  const rootKind: RootKind = VALID_ROOT_KINDS.includes(v.rootKind as RootKind)
    ? (v.rootKind as RootKind)
    : DEFAULT_STATE.rootKind;
  const readonlyMode: ReadonlyMode = VALID_READONLY_MODES.includes(v.readonlyMode as ReadonlyMode)
    ? (v.readonlyMode as ReadonlyMode)
    : DEFAULT_STATE.readonlyMode;
  const state: ToolState = {
    json: stringOr(v.json, DEFAULT_STATE.json),
    rootName: stringOr(v.rootName, DEFAULT_STATE.rootName),
    rootKind,
    readonlyMode,
    nullable: boolOr(v.nullable, DEFAULT_STATE.nullable),
    history: validHistory(v.history),
  };
  return { success: true, data: state };
}

/** Append a history entry to state, capped at MAX_HISTORY, newest first. */
export function withHistory(state: ToolState, text: string, now = new Date()): ToolState {
  const entry: HistoryEntry = { text, createdAt: now.toISOString() };
  return { ...state, history: [entry, ...state.history].slice(0, MAX_HISTORY) };
}

/** True when a serialized string round-trips back to the same state. */
export function roundTrips(state: ToolState): boolean {
  try {
    const restored = deserializeState(JSON.parse(serializeState(state)));
    return restored.success && JSON.stringify(restored.data) === JSON.stringify(state);
  } catch {
    return false;
  }
}

export const jsonToTypeScriptInterfaceTool: Tool<ToolState> = {
  id: toolConfig.id,
  name: toolConfig.name,
  version: toolConfig.version,
  config: toolConfig,
  initialState: { ...DEFAULT_STATE },
  serialize: serializeState,
  deserialize: deserializeState,
  exporters: [
    { format: 'png', loader: () => import('./exporters/png') },
    { format: 'jpeg', loader: () => import('./exporters/jpeg') },
    { format: 'webp', loader: () => import('./exporters/webp') },
    { format: 'pdf', loader: () => import('./exporters/pdf') },
  ],
};
