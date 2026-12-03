/* SPDX-License-Identifier: MPL-2.0 */

declare const __THOUGHTCRAFT_PORTABLE_PILOT__: boolean;
declare const __THOUGHTCRAFT_V2_PILOT__: boolean;

/**
 * Compiled into main.js from the same constants that gate the pilot features.
 * Packaging and install scripts read it to prove which pilots a binary really enables.
 */
export const BUILD_EDITION = `thoughtcraft-edition:v2-pilot=${__THOUGHTCRAFT_V2_PILOT__};portable-pilot=${__THOUGHTCRAFT_PORTABLE_PILOT__}`;
