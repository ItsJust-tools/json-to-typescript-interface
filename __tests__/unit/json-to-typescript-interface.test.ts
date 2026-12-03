import { describe, it, expect } from 'vitest';
import { generateTypeScript, sanitizeIdentifier } from '@/tool/generate';
import {
  jsonToTypeScriptInterfaceTool,
  serializeState,
  deserializeState,
  withHistory,
  roundTrips,
} from '@/tool/tool-definition';
import { DEFAULT_STATE, MAX_HISTORY, type ToolState } from '@/tool/types';
import { summaryText, optionsForState, generatedCode } from '@/tool/summary';

const state = (patch: Partial<ToolState> = {}): ToolState => ({ ...DEFAULT_STATE, ...patch });

const baseOptions = () => ({ ...optionsForState(DEFAULT_STATE), rootName: '' });

describe('sanitizeIdentifier', () => {
  it('camel-cases spaced and dashed keys', () => {
    expect(sanitizeIdentifier('user name')).toBe('UserName');
    expect(sanitizeIdentifier('order-id')).toBe('OrderId');
    expect(sanitizeIdentifier('foo_bar')).toBe('FooBar');
  });

  it('handles empty, numeric and reserved words', () => {
    expect(sanitizeIdentifier('')).toBe('');
    expect(sanitizeIdentifier('123abc')).toBe('_123abc');
    expect(sanitizeIdentifier('type')).toBe('TypeType');
    expect(sanitizeIdentifier('class')).toBe('ClassType');
  });
});

describe('generateTypeScript — object roots', () => {
  it('generates a flat interface', () => {
    const result = generateTypeScript('{"name":"a","age":3,"ok":true,"n":null}', baseOptions());
    expect(result.error).toBeNull();
    expect(result.code).toBe(
      [
        'export interface Root {',
        '  name: string;',
        '  age: number;',
        '  ok: boolean;',
        '  n: null;',
        '}',
        '',
      ].join('\n')
    );
    expect(result.typeCount).toBe(1);
  });

  it('uses the configured root name', () => {
    const result = generateTypeScript('{"a":1}', { ...baseOptions(), rootName: 'User' });
    expect(result.code).toContain('export interface User {');
  });

  it('emits a type alias for type roots', () => {
    const result = generateTypeScript('{"a":1}', { ...baseOptions(), rootKind: 'type' });
    expect(result.code).toContain('export type Root = {');
  });

  it('adds readonly when enabled', () => {
    const result = generateTypeScript('{"a":1}', {
      ...baseOptions(),
      readonlyMode: 'all',
    });
    expect(result.code).toContain('readonly a: number;');
  });

  it('adds nullable unions when enabled', () => {
    const result = generateTypeScript('{"a":1,"s":"x"}', {
      ...baseOptions(),
      nullable: true,
    });
    expect(result.code).toContain('a: number | null;');
    expect(result.code).toContain('s: string | null;');
  });
});

describe('generateTypeScript — nesting and arrays', () => {
  it('creates nested interfaces named after their keys', () => {
    const json = '{"profile":{"city":"x"},"meta":{"tag":"y"}}';
    const result = generateTypeScript(json, baseOptions());
    expect(result.code).toContain('export interface Root {');
    expect(result.code).toContain('profile: Profile;');
    expect(result.code).toContain('export interface Profile {');
    expect(result.code).toContain('city: string;');
    expect(result.code).toContain('export interface Meta {');
    expect(result.typeCount).toBe(3);
  });

  it('deduplicates structurally identical sub-objects', () => {
    const json = JSON.stringify({
      left: { a: 1 },
      right: { a: 2 },
    });
    const result = generateTypeScript(json, baseOptions());
    expect(result.code).toMatch(/export interface Left \{/);
    expect(result.code).not.toContain('export interface Right {');
    expect(result.code).toContain('right: Left;');
  });

  it('types array roots and element inference', () => {
    const list = generateTypeScript('["a", 1, true]', baseOptions());
    expect(list.code).toBe('export type Root = (string | number | boolean)[];\n');

    const strings = generateTypeScript('["a", "b"]', baseOptions());
    expect(strings.code).toBe('export type Root = string[];\n');

    const objects = generateTypeScript('[{"id":1},{"id":2}]', baseOptions());
    expect(objects.code).toContain('export type Root = RootItem[];');
    expect(objects.code).toContain('export interface RootItem {');
    expect(objects.code).toContain('id: number;');
  });

  it('handles empty arrays', () => {
    const result = generateTypeScript('{"items":[]}', baseOptions());
    expect(result.code).toContain('items: unknown[];');
  });

  it('quotes non-identifier keys', () => {
    const result = generateTypeScript('{"foo bar":1,"kebab-case":2}', baseOptions());
    expect(result.code).toContain('"foo bar": number;');
    expect(result.code).toContain('"kebab-case": number;');
  });

  it('generates empty object roots', () => {
    const result = generateTypeScript('{}', baseOptions());
    expect(result.error).toBeNull();
    expect(result.code).toContain('export interface Root {}');
  });

  it('handles scalar and null roots', () => {
    expect(generateTypeScript('"hi"', baseOptions()).code).toBe('export type Root = string;\n');
    expect(generateTypeScript('42', baseOptions()).code).toBe('export type Root = number;\n');
    expect(generateTypeScript('true', baseOptions()).code).toBe('export type Root = boolean;\n');
    expect(generateTypeScript('null', baseOptions()).code).toBe('export type Root = null;\n');
  });
});

describe('generateTypeScript — error cases', () => {
  it('reports invalid JSON', () => {
    const result = generateTypeScript('{"a":', baseOptions());
    expect(result.code).toBeNull();
    expect(result.error).toMatch(/^Invalid JSON/);
  });

  it('reports empty input', () => {
    const result = generateTypeScript('   ', baseOptions());
    expect(result.code).toBeNull();
    expect(result.error).toMatch(/Paste some JSON/);
  });

  it('rejects excessive nesting with an error', () => {
    let value: unknown = 'leaf';
    for (let i = 0; i < 1000; i += 1) value = { next: value };
    const result = generateTypeScript(JSON.stringify(value), baseOptions());
    expect(result.code).toBeNull();
    expect(result.error).toMatch(/nesting too deep/);
  });

  it('handles deep but reasonable nesting', () => {
    let value: unknown = 'leaf';
    for (let i = 0; i < 100; i += 1) value = { next: value };
    const result = generateTypeScript(JSON.stringify(value), baseOptions());
    expect(result.code).not.toBeNull();
    expect(result.typeCount).toBe(100);
  });
});

describe('serialize / deserialize', () => {
  it('round-trips full state', () => {
    const s = state({
      json: '{"a":1}',
      rootName: 'Thing',
      rootKind: 'type',
      readonlyMode: 'all',
      nullable: true,
    });
    expect(roundTrips(s)).toBe(true);
    const restored = deserializeState(JSON.parse(serializeState(s)));
    expect(restored.success).toBe(true);
    if (restored.success) expect(restored.data).toEqual(s);
  });

  it('repairs invalid payloads with defaults', () => {
    const repaired = deserializeState({
      json: '{"ok":true}',
      rootKind: 'bogus',
      readonlyMode: 'weird',
      nullable: 'yes',
      history: [{ text: 'x', createdAt: '2026-12-01T00:00:00.000Z' }, 42],
    });
    expect(repaired.success).toBe(true);
    if (repaired.success) {
      expect(repaired.data.json).toBe('{"ok":true}');
      expect(repaired.data.rootKind).toBe(DEFAULT_STATE.rootKind);
      expect(repaired.data.readonlyMode).toBe(DEFAULT_STATE.readonlyMode);
      expect(repaired.data.nullable).toBe(DEFAULT_STATE.nullable);
      expect(repaired.data.history).toHaveLength(1);
      expect(repaired.data.rootName).toBe(DEFAULT_STATE.rootName);
    }
  });

  it('rejects non-object payloads', () => {
    for (const bad of [null, 'str', 42, ['arr'], undefined]) {
      const result = deserializeState(bad);
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error).toMatch(/Invalid data format/);
    }
  });

  it('caps history at MAX_HISTORY via withHistory', () => {
    let s = state();
    for (let i = 0; i < MAX_HISTORY + 5; i += 1) {
      s = withHistory(s, `entry ${i}`, new Date(`2026-12-01T00:00:${String(i).padStart(2, '0')}Z`));
    }
    expect(s.history).toHaveLength(MAX_HISTORY);
    expect(s.history[0]?.text).toBe(`entry ${MAX_HISTORY + 4}`);
  });
});

describe('tool definition wiring', () => {
  it('exposes config and tool identity', () => {
    expect(jsonToTypeScriptInterfaceTool.id).toBe('json-to-typescript-interface');
    expect(jsonToTypeScriptInterfaceTool.name).toBe('JSON to TypeScript Interface');
    expect(jsonToTypeScriptInterfaceTool.initialState).toEqual(DEFAULT_STATE);
  });

  it('provides summary and code helpers', () => {
    const s = state({ json: '{"a":{"b":1}}', rootName: 'Thing' });
    expect(summaryText(s)).toBe('2 types · 7 lines');
    expect(generatedCode(s)).toContain('export interface Thing {');
    expect(summaryText(state({ json: '' }))).toBe('Empty input');
    expect(summaryText(state({ json: '{oops' }))).toBe('Invalid JSON');
  });
});
