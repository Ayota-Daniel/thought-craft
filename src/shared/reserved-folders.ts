/* SPDX-License-Identifier: MPL-2.0 */

/** The local template catalogue lives here; notes must not be created inside it. */
export const TEMPLATE_CATALOGUE_FOLDER = 'Thoughtcraft/templates';

/**
 * True when a type folder would place notes inside a technical folder.
 * The comparison ignores case and Unicode form, like the folder collision checks.
 */
export function isReservedTypeFolder(folder: string): boolean {
  const normalized = folder.normalize('NFC').toLowerCase();
  const reserved = TEMPLATE_CATALOGUE_FOLDER.toLowerCase();
  return normalized === reserved || normalized.startsWith(reserved + '/');
}
