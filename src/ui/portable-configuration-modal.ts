import { Modal, type App } from 'obsidian';
import { defaultProjectPath, readProject } from '../infrastructure/portable-config/model';
import {
  applyPortableMigration,
  inspectPortableSelection,
  planPortableMigration,
  restorePortableMigration,
  selectPortableProject,
} from '../infrastructure/portable-config/migration';
import type { ConfigIO } from '../infrastructure/portable-config/persistence';

type Mode = 'migrate' | 'select' | 'restore';

export class PortableConfigurationModal extends Modal {
  constructor(
    app: App,
    private mode: Mode,
    private io: ConfigIO,
    private technicalPath: string,
    private transition: (work: () => Promise<void>) => Promise<void>,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText('Thoughtcraft portable configuration');
    this.contentEl.createEl('p', { text: 'Isolated fixture vault only.' });
    const path =
      this.mode === 'select'
        ? this.contentEl.createEl('input', {
            attr: { 'aria-label': 'Portable project path', placeholder: defaultProjectPath },
          })
        : undefined;
    const preview = this.contentEl.createEl('button', { text: 'Review plan' });
    const summary = this.contentEl.createEl('p', { attr: { role: 'status' } });
    const confirm = this.contentEl.createEl('button', { text: 'Confirm', cls: 'mod-cta' });
    confirm.disabled = true;

    preview.onclick = async () => {
      confirm.disabled = true;
      preview.disabled = true;
      try {
        const [description, work] = await this.prepare(path?.value.trim() || defaultProjectPath);
        summary.setText(description);
        confirm.disabled = false;
        confirm.onclick = async () => {
          confirm.disabled = true;
          preview.disabled = true;
          try {
            await this.transition(work);
            summary.setText(
              'Verified. Disable and re-enable Thoughtcraft to reload configuration.',
            );
          } catch (error) {
            summary.setText(String(error));
            preview.disabled = false;
          }
        };
      } catch (error) {
        summary.setText(String(error));
      } finally {
        preview.disabled = false;
      }
    };
  }

  private async prepare(path: string): Promise<[string, () => Promise<void>]> {
    if (this.mode === 'select') {
      const selection = await inspectPortableSelection(this.io, this.technicalPath, path);
      return [
        `Attach project ${selection.project.id} at ${path}. Existing notes will stay in place.`,
        () => selectPortableProject(this.io, this.technicalPath, selection),
      ];
    }
    const plan = await planPortableMigration(this.io, this.technicalPath);
    if (this.mode === 'restore') {
      return [
        `Restore the verified configuration for ${defaultProjectPath}. Post-migration edits prevent in-place restoration. Digest ${plan.sha256}.`,
        () => restorePortableMigration(this.io, this.technicalPath, plan.sha256),
      ];
    }
    const { creative } = readProject(plan.project);
    return [
      `Destination ${defaultProjectPath}. Includes the capture path, ${(creative.entityTypes as unknown[]).length} type entries, ${(creative.workspaces as unknown[]).length} Workspace entries and ${(creative.boards as unknown[]).length} boards. Local preferences and unknown legacy fields stay in data.json. Markdown stays in place. Digest ${plan.sha256}.`,
      () => applyPortableMigration(this.io, this.technicalPath, plan, plan.sha256),
    ];
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
