/* SPDX-License-Identifier: MPL-2.0 */

import type { Modal } from 'obsidian';

export const MODAL_NOT_SHOWN =
  'Thoughtcraft could not open this window. Bring Obsidian to the front and try again.';

/**
 * Opens a modal and reports whether Obsidian actually attached it to the page.
 *
 * Obsidian 1.15 does not attach a modal while its window is unfocused, and it then never
 * calls onClose. The plugin keeps each open modal to prevent duplicates, so a caller must
 * forget the modal when this returns false. Otherwise the command stays inert until the
 * plugin reloads (M17R, P2-2).
 */
export function openModal(modal: Pick<Modal, 'open' | 'containerEl'>): boolean {
  modal.open();
  return modal.containerEl.isConnected;
}
