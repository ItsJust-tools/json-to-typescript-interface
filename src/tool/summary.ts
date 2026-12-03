import { generateTypeScript, type GenerateOptions } from './generate';
import type { ToolState } from './types';

/** Build generator options from the current tool state. */
export function optionsForState(
  state: Pick<ToolState, 'rootName' | 'rootKind' | 'readonlyMode' | 'nullable'>
): GenerateOptions {
  return {
    rootName: state.rootName,
    rootKind: state.rootKind,
    readonlyMode: state.readonlyMode,
    nullable: state.nullable,
    unknownFallback: true,
  };
}

/** The generated TypeScript source for the current state, or '' on error. */
export function generatedCode(state: ToolState): string {
  const result = generateTypeScript(state.json, optionsForState(state));
  return result.code ?? '';
}

/** One-line summary for the status bar and copy output. */
export function summaryText(state: ToolState): string {
  if (!state.json.trim()) return 'Empty input';
  const result = generateTypeScript(state.json, optionsForState(state));
  if (result.error) return 'Invalid JSON';
  const noun = result.typeCount === 1 ? 'type' : 'types';
  return `${result.typeCount} ${noun} · ${result.lineCount} lines`;
}
