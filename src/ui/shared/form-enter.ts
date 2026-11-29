import type { Scope } from 'obsidian';

/** Keep a focused name field on the form's validated submit path in the modal keymap. */
export function bindFormEnter(
  scope: Scope,
  input: HTMLInputElement,
  form: HTMLFormElement,
  submit: HTMLButtonElement,
): () => void {
  const binding = scope.register([], 'Enter', (event) => {
    if (
      event.target !== input ||
      event.isComposing ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    event.preventDefault();
    if (!event.repeat && !submit.disabled) form.requestSubmit(submit);
    return false;
  });
  return () => scope.unregister(binding);
}
