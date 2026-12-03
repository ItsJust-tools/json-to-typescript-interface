/**
 * Pure, client-side JSON → TypeScript interface/type generation.
 *
 * The generator walks the parsed JSON document, assigns a named type to
 * every distinct object (deduplicated by identity so shared sub-objects
 * are emitted once), and emits a declaration file with `export` keywords.
 */

export type RootKind = 'interface' | 'type';

export type ReadonlyMode = 'none' | 'all';

export interface GenerateOptions {
  /** Name of the root type (sanitized; falls back to "Root" when empty). */
  rootName: string;
  /** Whether the root object is emitted as an interface or a type alias. */
  rootKind: RootKind;
  /** Emit `readonly` on every property. */
  readonlyMode: ReadonlyMode;
  /** Append `| null` to every property whose value is non-null. */
  nullable: boolean;
  /** Use `unknown` for empty arrays and arrays with mixed/unknown elements. */
  unknownFallback: boolean;
}

export interface GenerateResult {
  /** Generated TypeScript source, or null when the input is invalid. */
  code: string | null;
  /** Human readable error message, or null when generation succeeded. */
  error: string | null;
  /** Number of named types emitted. */
  typeCount: number;
  /** Number of output lines. */
  lineCount: number;
}

const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

const RESERVED_WORDS = new Set([
  'any',
  'boolean',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'let',
  'new',
  'null',
  'number',
  'object',
  'package',
  'private',
  'protected',
  'public',
  'return',
  'string',
  'switch',
  'symbol',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'var',
  'void',
  'while',
  'with',
]);

/** Sanitize an arbitrary key into a valid TypeScript identifier. */
export function sanitizeIdentifier(raw: string): string {
  let out = raw
    .replace(/[^A-Za-z0-9$]+/g, ' ')
    .split(' ')
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  if (!out) return '';
  if (/^[0-9]/.test(out)) out = `_${out}`;
  if (RESERVED_WORDS.has(out.toLowerCase())) out = `${out}Type`;
  return out;
}

function quoteKey(key: string): string {
  return IDENT_RE.test(key) ? key : JSON.stringify(key);
}

/** A parsed JSON value is a plain object (not array, not null). */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface BuildContext {
  options: GenerateOptions;
  /** Maps structural JSON key → generated declaration name. */
  names: Map<string, string>;
  /** Emitted declarations, in first-seen order. */
  declarations: string[];
  /** Used names, for de-duplication. */
  usedNames: Set<string>;
  /** Current object nesting depth, for the depth guard. */
  depth: number;
  /** Error encountered while walking, or null. */
  error: string | null;
}

/** Maximum object nesting depth before generation aborts with an error. */
const MAX_DEPTH = 500;

function claimName(ctx: BuildContext, base: string): string {
  const fallback = base || 'Root';
  let candidate = fallback;
  let suffix = 2;
  while (ctx.usedNames.has(candidate)) {
    candidate = `${fallback}${suffix}`;
    suffix += 1;
  }
  ctx.usedNames.add(candidate);
  return candidate;
}

/**
 * Structural signature of a JSON value (keys + value kinds), used to
 * deduplicate objects that share a shape even when their values differ.
 */
function shapeSignature(value: unknown): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'string':
      return 's';
    case 'number':
      return 'n';
    case 'boolean':
      return 'b';
    case 'object':
      break;
    default:
      return 'u';
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => shapeSignature(entry)).join(',')}]`;
  }
  const valueObj = value as Record<string, unknown>;
  const keys = Object.keys(valueObj).sort();
  return `{${keys.map((key) => `${key}:${shapeSignature(valueObj[key])}`).join(',')}}`;
}

/** Emit (or reuse) a named declaration for a plain object. */
function objectDeclaration(
  ctx: BuildContext,
  value: Record<string, unknown>,
  nameHint: string
): string {
  // Shape-based key: parsed JSON cannot share references, so objects with
  // identical structure are deduplicated into a single type.
  const structuralKey = shapeSignature(value);
  const existing = ctx.names.get(structuralKey);
  if (existing) return existing;
  const name = claimName(ctx, sanitizeIdentifier(nameHint) || 'Nested');
  ctx.names.set(structuralKey, name);

  const { readonlyMode } = ctx.options;
  const prefix = readonlyMode === 'all' ? 'readonly ' : '';
  ctx.depth += 1;
  const tooDeep = ctx.depth > MAX_DEPTH;
  if (tooDeep) ctx.error = 'JSON nesting too deep (maximum 500 levels).';
  const members = Object.keys(value).map((key) => {
    const memberType = tooDeep ? 'unknown' : valueType(ctx, value[key], key);
    return `  ${prefix}${quoteKey(key)}: ${memberType};`;
  });
  ctx.depth -= 1;

  ctx.declarations.push(`export interface ${name} {\n${members.join('\n')}\n}`);
  return name;
}

/** Inline type reference for a JSON value. `nameHint` names nested objects. */
function valueType(ctx: BuildContext, value: unknown, nameHint = 'Nested'): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'string':
      return nullable(ctx, 'string');
    case 'number':
      return nullable(ctx, 'number');
    case 'boolean':
      return nullable(ctx, 'boolean');
    case 'object':
      break;
    default:
      return 'unknown';
  }

  if (Array.isArray(value)) {
    const base = arrayElementType(ctx, value, nameHint);
    return nullable(ctx, `${base}[]`);
  }

  const base = objectDeclaration(ctx, value as Record<string, unknown>, nameHint);
  return nullable(ctx, base);
}

/** Best-effort element type for a JSON array. */
function arrayElementType(ctx: BuildContext, value: unknown[], nameHint: string): string {
  if (value.length === 0) return ctx.options.unknownFallback ? 'unknown' : 'never';
  const elementTypes = [...new Set(value.map((entry) => valueType(ctx, entry, `${nameHint}Item`)))];
  if (elementTypes.length === 1) return elementTypes[0] ?? 'unknown';
  // Mixed elements: emit a parenthesized union of the distinct element types.
  const members = new Set<string>();
  for (const element of elementTypes) {
    for (const part of element.split(' | ')) members.add(part);
  }
  return `(${[...members].join(' | ')})`;
}

function nullable(ctx: BuildContext, base: string): string {
  return ctx.options.nullable ? `${base} | null` : base;
}

/** Generate TypeScript from a JSON string. Never throws. */
export function generateTypeScript(json: string, options: GenerateOptions): GenerateResult {
  const trimmed = json.trim();
  if (!trimmed) {
    return {
      code: null,
      error: 'Paste some JSON to generate TypeScript types.',
      typeCount: 0,
      lineCount: 0,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid JSON';
    return {
      code: null,
      error: `Invalid JSON: ${message}`,
      typeCount: 0,
      lineCount: 0,
    };
  }

  const ctx: BuildContext = {
    options,
    names: new Map(),
    declarations: [],
    usedNames: new Set(),
    depth: 0,
    error: null,
  };

  const rootName = claimName(ctx, sanitizeIdentifier(options.rootName) || 'Root');
  ctx.usedNames.add(rootName);

  if (parsed === null) {
    ctx.declarations.push(`export type ${rootName} = null;`);
  } else if (
    typeof parsed === 'string' ||
    typeof parsed === 'number' ||
    typeof parsed === 'boolean'
  ) {
    ctx.declarations.push(`export type ${rootName} = ${typeof parsed};`);
  } else if (Array.isArray(parsed)) {
    const element = arrayElementType(ctx, parsed, rootName);
    ctx.declarations.push(`export type ${rootName} = ${element}[];`);
  } else if (isPlainObject(parsed)) {
    const props = Object.keys(parsed).map((key) => {
      const prefix = ctx.options.readonlyMode === 'all' ? 'readonly ' : '';
      return `  ${prefix}${quoteKey(key)}: ${valueType(ctx, parsed[key], key)};`;
    });
    const body = props.length > 0 ? `\n${props.join('\n')}\n` : '';
    if (ctx.options.rootKind === 'interface') {
      ctx.declarations.push(`export interface ${rootName} {${body}}`);
    } else {
      ctx.declarations.push(`export type ${rootName} = {${body}};`);
    }
  } else {
    ctx.error = 'Unsupported JSON root value.';
  }

  if (ctx.error) {
    return { code: null, error: ctx.error, typeCount: 0, lineCount: 0 };
  }

  const code = `${ctx.declarations.join('\n\n')}\n`;
  return {
    code,
    error: null,
    typeCount: ctx.declarations.length,
    lineCount: code.split('\n').length - 1,
  };
}
