/* SPDX-License-Identifier: MPL-2.0 */

import { validateTemplate } from '../application/template-validation';
import { configText, parseConfig } from './portable-config/model';

export const maxTemplateBytes = 256 * 1024;

export function readTemplate(text: string) {
  if (new TextEncoder().encode(text).length > maxTemplateBytes)
    throw new Error('A template file can be at most 256 KiB.');
  return validateTemplate(parseConfig(text, 'Template'));
}

export function templateText(value: unknown): string {
  const text = configText(validateTemplate(value));
  readTemplate(text);
  return text;
}
