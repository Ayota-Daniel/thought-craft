import { expect, it, vi } from 'vitest';
import type { KeymapEventHandler, KeymapEventListener, Scope } from 'obsidian';
import { bindFormEnter } from '../src/ui/shared/form-enter';

function formFixture() {
  const input = {} as HTMLInputElement;
  const submit = { disabled: false } as HTMLButtonElement;
  const requestSubmit = vi.fn();
  const form = { requestSubmit } as unknown as HTMLFormElement;
  const unregister = vi.fn();
  const handler = {} as KeymapEventHandler;
  const register = vi.fn(() => handler);
  const release = bindFormEnter({ register, unregister } as unknown as Scope, input, form, submit);
  const [modifiers, key, run] = register.mock.calls[0] as unknown as [
    [],
    string,
    KeymapEventListener,
  ];
  const fire = (event: Partial<KeyboardEvent> = {}) => {
    const preventDefault = vi.fn();
    const handled = run(
      { key: 'Enter', target: input, preventDefault, ...event } as KeyboardEvent,
      {} as Parameters<KeymapEventListener>[1],
    );
    return { handled, preventDefault };
  };
  return { submit, requestSubmit, unregister, handler, release, fire, key, modifiers };
}

it('submits through the form for Enter and consumes repeats and pending submissions', () => {
  const fixture = formFixture();
  expect(fixture.modifiers).toEqual([]);
  expect(fixture.key).toBe('Enter');
  const first = fixture.fire();
  expect(first.preventDefault).toHaveBeenCalledOnce();
  expect(first.handled).toBe(false);
  expect(fixture.requestSubmit).toHaveBeenCalledWith(fixture.submit);
  expect(fixture.fire({ repeat: true }).handled).toBe(false);
  fixture.submit.disabled = true;
  expect(fixture.fire().handled).toBe(false);
  expect(fixture.requestSubmit).toHaveBeenCalledTimes(1);
  fixture.release();
  expect(fixture.unregister).toHaveBeenCalledWith(fixture.handler);
});

it('leaves input composition, modifier shortcuts and other controls to the host', () => {
  const fixture = formFixture();
  for (const event of [
    { isComposing: true },
    { shiftKey: true },
    { ctrlKey: true },
    { target: {} as EventTarget },
  ]) {
    const result = fixture.fire(event);
    expect(result.handled).toBeUndefined();
    expect(result.preventDefault).not.toHaveBeenCalled();
  }
  expect(fixture.requestSubmit).not.toHaveBeenCalled();
});
