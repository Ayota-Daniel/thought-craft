import { Modal, type App } from 'obsidian';
import {
  backupFromPlan,
  checkResume,
  planMigration,
  type VaultSnapshot,
} from '../infrastructure/data-model-v2/migration';
import { parseKeyChoices } from '../infrastructure/data-model-v2/properties';

export class MigrationPreviewModal extends Modal {
  constructor(
    app: App,
    private snapshot: () => Promise<VaultSnapshot>,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText('Data Model V2 migration preview');
    this.modalEl.addClass('thoughtcraft-modal');
    this.contentEl.createEl('p', {
      text: 'Analyze the vault and review proposed changes. This preview cannot write notes.',
    });
    const label = this.contentEl.createEl('label', { text: 'Explicit key choices (JSON array)' });
    const choices = label.createEl('textarea', {
      attr: {
        rows: '4',
        placeholder:
          '[{"scope":"schema","owner":"character","key":"role","markdownKey":"character_role"}]',
      },
    });
    const check = this.contentEl.createEl('label');
    const confirmed = check.createEl('input', { type: 'checkbox' });
    check.appendText(' Use these key choices for this preview');
    const analyze = this.contentEl.createEl('button', { text: 'Analyze vault', cls: 'mod-cta' });
    const report = this.contentEl.createDiv({ attr: { role: 'status' } });
    analyze.onclick = async () => {
      analyze.disabled = true;
      report.setText('Reading notes…');
      try {
        const selected = parseKeyChoices(choices.value || '[]');
        if (selected.length && !confirmed.checked) {
          throw new Error('Confirm your key choices before analyzing.');
        }
        const snapshot = await this.snapshot();
        const plan = planMigration(snapshot, selected);
        const backup = backupFromPlan(plan);
        const readiness = checkResume(plan, snapshot, backup);
        const proposed = plan.notes.filter(({ after }) => after !== undefined);
        report.empty();
        report.createEl('p', {
          text: `${plan.notes.length} notes scanned. ${proposed.length} conversion previews. ${plan.notes.filter((note) => note.issues.length).length} notes need review.`,
        });
        report.createEl('p', {
          text: `Backup preview contains ${backup.originals.length} original note texts and the configuration snapshot. A disk backup is verified separately in the fixture pilot.`,
        });
        if (!snapshot.propertyTypes) {
          report.createEl('p', {
            text: 'Native types are unverified in this vault. Review the suggestions in a pilot fixture before applying any conversion.',
          });
        }
        for (const blocker of readiness.blockers) report.createEl('p', { text: blocker });
        for (const note of plan.notes) {
          if (!note.issues.length && note.after === undefined) continue;
          const item = report.createEl('details');
          item.createEl('summary', { text: `${note.path} · ${note.state}` });
          for (const issue of note.issues) item.createEl('p', { text: issue });
          if (note.after !== undefined) {
            item.createEl('h4', { text: 'Original' });
            item.createEl('pre', { text: note.before ?? '' });
            item.createEl('h4', { text: 'Proposed V2' });
            item.createEl('pre', { text: note.after });
          }
        }
      } catch (error) {
        report.setText(error instanceof Error ? error.message : String(error));
      } finally {
        analyze.disabled = false;
      }
    };
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
