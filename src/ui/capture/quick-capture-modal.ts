import { Modal, setIcon, type App } from 'obsidian';

/**
 * Fast capture: one text field, no forced choices. The Idea always goes to
 * the active Workspace, which is shown as context only.
 */
export class QuickCaptureModal extends Modal {
  private pending = false;
  private input!: HTMLTextAreaElement;
  private submitButton!: HTMLButtonElement;
  private errorEl!: HTMLElement;

  constructor(
    app: App,
    private workspaceLabel: string,
    private capture: (content: string) => Promise<void>,
    private closed: () => void,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText('Capture idea');
    this.modalEl.addClass('thoughtcraft-modal', 'thought-craft-capture');

    const label = this.contentEl.createEl('label', {
      cls: 'tc-capture-label',
      text: 'Your idea',
      attr: { for: 'tc-idea-input' },
    });
    label.addClass('tc-visually-hidden');

    this.input = this.contentEl.createEl('textarea', {
      cls: 'tc-capture-input',
      attr: { id: 'tc-idea-input', placeholder: 'A thought worth keeping…', rows: '5' },
    });
    this.input.addEventListener('keydown', (event) => {
      if (isPlainEnter(event)) {
        event.preventDefault();
        void this.submit();
      }
    });
    this.input.addEventListener('input', () => {
      this.submitButton.disabled = this.pending || !this.input.value.trim();
    });

    this.renderContext();
    this.errorEl = this.contentEl.createDiv({ cls: 'tc-error', attr: { role: 'alert' } });
    this.renderFooter();
    this.input.focus();
  }

  onClose(): void {
    this.contentEl.empty();
    this.closed();
  }

  /** Shows where the Idea will be saved. It is information, not a choice. */
  private renderContext(): void {
    const context = this.contentEl.createDiv({ cls: 'tc-capture-context' });
    const pill = context.createSpan({ cls: 'tc-capture-workspace' });
    const icon = pill.createSpan({ cls: 'tc-icon', attr: { 'aria-hidden': 'true' } });
    setIcon(icon, 'layers');
    pill.createSpan({ text: 'Workspace' });
    pill.createSpan({ cls: 'tc-workspace-name', text: this.workspaceLabel });
  }

  private renderFooter(): void {
    const footer = this.contentEl.createDiv({ cls: 'tc-capture-footer' });
    const hint = footer.createSpan({ cls: 'tc-keyboard-hint' });
    hint.createEl('kbd', { text: 'Enter' });
    hint.appendText(' to capture · ');
    hint.createEl('kbd', { text: 'Shift+Enter' });
    hint.appendText(' for a new line');

    this.submitButton = footer.createEl('button', { cls: 'mod-cta', text: 'Capture idea' });
    this.submitButton.disabled = true;
    this.submitButton.addEventListener('click', () => {
      void this.submit();
    });
  }

  private async submit(): Promise<void> {
    if (this.pending || !this.input.value.trim()) return;
    this.pending = true;
    this.submitButton.disabled = true;
    this.submitButton.setText('Capturing…');
    this.input.disabled = true;
    this.errorEl.setText('');
    try {
      await this.capture(this.input.value);
      this.close();
    } catch (error) {
      this.errorEl.setText(
        error instanceof Error ? error.message : 'Could not capture this idea. Please try again.',
      );
      this.pending = false;
      this.input.disabled = false;
      this.submitButton.disabled = false;
      this.submitButton.setText('Capture idea');
      this.input.focus();
    }
  }
}

/** Enter submits; Shift+Enter, IME composition and modifier shortcuts keep their usual meaning. */
function isPlainEnter(event: KeyboardEvent): boolean {
  const modified = event.shiftKey || event.ctrlKey || event.metaKey || event.altKey;
  return event.key === 'Enter' && !modified && !event.isComposing;
}
