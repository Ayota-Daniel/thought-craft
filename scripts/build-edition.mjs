/* SPDX-License-Identifier: MPL-2.0 */

/** Reads the pilot flags compiled into a main.js bundle (see src/build-edition.ts). */
export function readBuildEdition(mainText) {
  const matches = [
    ...mainText.matchAll(/thoughtcraft-edition:v2-pilot=(true|false);portable-pilot=(true|false)/g),
  ];
  if (matches.length !== 1) {
    throw new Error('main.js has no single Thoughtcraft build edition marker.');
  }
  const [, v2, portable] = matches[0];
  const edition = { v2Pilot: v2 === 'true', portablePilot: portable === 'true' };
  return { ...edition, pilot: edition.v2Pilot || edition.portablePilot };
}

/** An ordinary development install must receive a standard build unless pilots were requested. */
export function assertInstallableEdition(mainText, allowPilot) {
  const edition = readBuildEdition(mainText);
  if (edition.pilot && !allowPilot) {
    throw new Error(
      'main.js is a pilot build (V2 or portable storage enabled). Run `npm run build` for a ' +
        'standard build, or pass --allow-pilot to install the pilot into an isolated fixture vault.',
    );
  }
  return edition;
}
