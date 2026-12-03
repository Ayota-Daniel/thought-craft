/* SPDX-License-Identifier: MPL-2.0 */

export interface BuildEdition {
  v2Pilot: boolean;
  portablePilot: boolean;
  pilot: boolean;
}

export function readBuildEdition(mainText: string): BuildEdition;
export function assertInstallableEdition(mainText: string, allowPilot: boolean): BuildEdition;
