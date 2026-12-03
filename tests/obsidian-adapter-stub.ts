import { load, CORE_SCHEMA } from 'js-yaml';

/** Minimal adapter contract for fault-injection tests, not an Obsidian emulator.
 * Real YAML, body preservation, native file APIs and UI are covered by native suites.
 */
export class TFile {
  extension = 'md';
  constructor(public path: string) {}
}
export class TFolder {}
export function getFrontMatterInfo(content: string) {
  const envelope = /^\uFEFF?---\r?\n([\s\S]*?)^---(?:\r?\n|$)/m.exec(content);
  if (envelope?.index === 0) return { exists: true, frontmatter: envelope[1]! };
  return { exists: true, frontmatter: content };
}
export function parseYaml(content: string): unknown {
  return load(content, { schema: CORE_SCHEMA });
}
export function normalizePath(path: string): string {
  return path;
}

export class Menu {
  constructor() {
    throw new Error('Obsidian Menu is unavailable in this harness.');
  }
}

export function setIcon(): never {
  throw new Error('Obsidian DOM icons are unavailable in this harness.');
}

/** Records notices so interface tests can assert what the user was told. */
export class Notice {
  static messages: string[] = [];
  constructor(public message: string) {
    Notice.messages.push(message);
  }
}

/** Enough of Modal for React components rendered inside one; not an Obsidian emulator. */
export class Modal {
  containerEl = { isConnected: false };
  constructor(public app: unknown) {}
  open(): void {}
  close(): void {}
}
