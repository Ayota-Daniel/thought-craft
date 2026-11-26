import { Notice, PluginSettingTab, Setting, type App } from 'obsidian';
import type ThoughtCraftPlugin from '../main';
import { ThoughtcraftGuide } from '../ui/guide/guide-modal';
import { validateSettings } from './settings';

/**
 * Only real settings appear here. The redesign groups them under headings and
 * links to the existing Guide; it adds no new stored setting.
 */
export class ThoughtCraftSettingsTab extends PluginSettingTab {
  constructor(
    app: App,
    private plugin: ThoughtCraftPlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    this.containerEl.empty();
    this.containerEl.addClass('tc-settings');

    this.renderIntroduction();
    this.renderCapture();
    this.renderOrganisation();
  }

  private renderIntroduction(): void {
    const intro = this.containerEl.createDiv({ cls: 'tc-settings-intro' });
    intro.createEl('h2', { text: 'Thoughtcraft' });
    intro.createEl('p', {
      cls: 'tc-settings-slogan',
      text: 'Give shape to ideas, whatever they may be, with complete freedom.',
    });
    new Setting(this.containerEl)
      .setName('Guide')
      .setDesc('How capture, cards, Brainstorm, Workspaces and Story fit together.')
      .addButton((button) =>
        button.setButtonText('Open guide').onClick(() => new ThoughtcraftGuide(this.app).open()),
      );
  }

  private renderCapture(): void {
    new Setting(this.containerEl).setName('Capture').setHeading();

    let folder = this.plugin.settings.entitiesFolder;
    new Setting(this.containerEl)
      .setName('Idea folder')
      .setDesc('Vault-relative folder for newly captured ideas. Existing notes stay in place.')
      .addText((text) =>
        text
          .setValue(folder)
          .setPlaceholder('Brainstorm/Ideas')
          .onChange((value) => {
            folder = value;
          }),
      );
    new Setting(this.containerEl).setName('Save capture settings').addButton((button) =>
      button
        .setButtonText('Save')
        .setCta()
        .onClick(async () => {
          try {
            const settings = validateSettings({
              entitiesFolder: folder,
              defaultWorkspace: this.plugin.settings.defaultWorkspace,
            });
            await this.plugin.updateSettings(settings);
            new Notice('Thoughtcraft settings saved.');
            this.display();
          } catch (error) {
            new Notice(error instanceof Error ? error.message : 'Could not save settings.');
          }
        }),
    );
  }

  private renderOrganisation(): void {
    new Setting(this.containerEl).setName('Organisation').setHeading();

    new Setting(this.containerEl)
      .setName('Workspaces')
      .setDesc(`Capture uses the active workspace: ${this.plugin.workspaces.getActive().label}.`)
      .addButton((button) =>
        button.setButtonText('Manage workspaces').onClick(() => this.plugin.openWorkspaceManager()),
      );
    new Setting(this.containerEl)
      .setName('Entity types and reusable properties')
      .setDesc('Manage global definitions for this vault. Entity values remain in Markdown.')
      .addButton((button) =>
        button.setButtonText('Manage entity types').onClick(() => {
          this.plugin.openTypeManager();
        }),
      );
  }
}
