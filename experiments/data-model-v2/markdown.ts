import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import { isRecord } from '../../src/shared/record';

export type Fields = Record<string, unknown>;

// This parser is already locked by the project's dev toolchain. It is never bundled.
const yaml = createRequire(import.meta.url)('js-yaml') as {
  CORE_SCHEMA: unknown;
  load(source: string, options: { schema: unknown }): unknown;
  dump(value: Fields, options: { schema: unknown; lineWidth: number }): string;
};

export interface MarkdownNote {
  fields: Fields;
  body: string;
  newline: string;
  bom: string;
  closingNewline: string;
  needsSyntaxPreservation: boolean;
}

function validateYamlTree(value: unknown, seen = new Set<object>()): void {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
      throw new Error('YAML number is outside the safe numeric range.');
    }
  }
  if (Array.isArray(value) || isRecord(value)) {
    if (seen.has(value)) throw new Error('Shared or recursive YAML alias.');
    seen.add(value);
    if (Object.prototype.hasOwnProperty.call(value, '<<'))
      throw new Error('YAML merge key requires review.');
    for (const child of Object.values(value)) validateYamlTree(child, seen);
  }
}

export function readYamlMapping(source: string): Fields {
  const raw = yaml.load(source, { schema: yaml.CORE_SCHEMA });
  const fields = raw === undefined ? {} : raw;
  if (!isRecord(fields)) throw new Error('Frontmatter must be a YAML mapping.');
  validateYamlTree(fields);
  return fields;
}

export function readMarkdown(text: string): MarkdownNote {
  const start = /^(\uFEFF)?---[ \t]*(\r?\n)/.exec(text);
  if (!start)
    return {
      fields: {},
      body: text,
      newline: '\n',
      bom: '',
      closingNewline: '\n',
      needsSyntaxPreservation: false,
    };

  const rest = text.slice(start[0].length);
  const end = /^---[ \t]*(\r?\n|$)/m.exec(rest);
  if (!end) throw new Error('Unclosed YAML frontmatter.');
  const yamlSource = rest.slice(0, end.index);
  // The experimental serializer lacks a concrete syntax tree. Hold even a
  // quoted match rather than risk discarding a user's comment or YAML binding.
  const needsSyntaxPreservation = /(?:^|[ \t])#|(?:^|[\s[{,:])[&*][^\s]/m.test(yamlSource);

  return {
    fields: readYamlMapping(yamlSource),
    body: rest.slice(end.index + end[0].length),
    newline: start[2]!,
    bom: start[1] ?? '',
    closingNewline: end[1]!,
    needsSyntaxPreservation,
  };
}

export function renderMarkdown(original: MarkdownNote, fields: Fields): string {
  if (original.needsSyntaxPreservation) {
    throw new Error('Possible YAML comment or anchor requires syntax-preserving conversion.');
  }
  const { newline } = original;
  const serialized = yaml.dump(fields, { schema: yaml.CORE_SCHEMA, lineWidth: -1 });
  const text =
    original.bom +
    '---' +
    newline +
    serialized.replace(/\n/g, newline) +
    '---' +
    original.closingNewline +
    original.body;
  const checked = readMarkdown(text);
  if (checked.body !== original.body || !isDeepStrictEqual(checked.fields, fields)) {
    throw new Error('YAML round trip changed content.');
  }
  return text;
}
