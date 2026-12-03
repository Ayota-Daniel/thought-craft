/* SPDX-License-Identifier: MPL-2.0 */

// Kept for the M17B guides. New milestones use scripts/package-editions.mjs directly.
import { packageEditions } from './package-editions.mjs';

console.log(await packageEditions('M17B', process.argv[2] ?? '.artifacts/M17B'));
