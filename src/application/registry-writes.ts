/* SPDX-License-Identifier: MPL-2.0 */

/** A template install shares this queue with both registries' ordinary edits. */
export class RegistryWrites {
  private tail = Promise.resolve();

  run<T>(write: () => Promise<T>): Promise<T> {
    const operation = this.tail.then(write);
    this.tail = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  }
}
