/* SPDX-License-Identifier: MPL-2.0 */

export function personalProfileDirectory(): string;
export function runtimeVersion(runtimePath: string): string;
export function syncedFolders(): Promise<string[]>;
export function assertIsolatedLaunch(options: {
  profile: string;
  vault: string;
  allowedRoots: string[];
  args: string[];
  markerFile: string;
}): Promise<void>;
