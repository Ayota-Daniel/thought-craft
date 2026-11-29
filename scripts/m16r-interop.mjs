import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function noteInterop(page, vault, folder) {
  const scenePath = 'A promise at the orchard.md';
  const annotatedPath = 'Annotated Location.md';
  const sourcePath = 'Source.md';
  const annotated = await readFile(join(vault, annotatedPath), 'utf8');
  const scene = await readFile(join(vault, scenePath), 'utf8');
  await page.waitForFunction(
    () =>
      globalThis.app.metadataCache.getFirstLinkpathDest('West/Shared', 'Source.md')?.path ===
      'West/Shared.md',
  );

  const fields = await page.evaluate(
    async ({ scenePath, annotatedPath }) => {
      const app = globalThis.app;
      const plugin = app.plugins.plugins['thought-craft'];
      const scene = app.vault.getAbstractFileByPath(scenePath);
      const annotatedLocation = plugin.entityIndex.getByPath(annotatedPath);
      const updatePace = async (value) => {
        await app.fileManager.processFrontMatter(scene, (fields) => {
          if (value === null) delete fields.story_pace;
          else fields.story_pace = value;
        });
        await plugin.repository.syncFile(scene);
        return plugin.entityIndex.getByPath(scenePath);
      };

      let annotationResult;
      try {
        await plugin.repository.addRelation(annotatedLocation.id, {
          type: 'related-to',
          targetEntityId: plugin.entityIndex.getByPath(scenePath).id,
        });
      } catch (error) {
        annotationResult = error.message;
      }
      const zero = await updatePace(0);
      const invalid = await updatePace('M16R Not a Number');
      const missing = await updatePace(null);
      return {
        annotationResult,
        explicitZero: zero.schemaValues?.pace,
        invalid: invalid.propertyIssues,
        missingExplicit: missing.schemaValues?.pace == null,
      };
    },
    { scenePath, annotatedPath },
  );
  assert.match(fields.annotationResult, /comment|anchor/i);
  assert.equal(fields.explicitZero, 0);
  assert.match(fields.invalid.join(' '), /number|finite/i);
  assert.equal(fields.missingExplicit, true);
  assert.equal(await readFile(join(vault, annotatedPath), 'utf8'), annotated);
  const changed = await readFile(join(vault, scenePath), 'utf8');
  assert.ok(changed.includes('foreign_metadata'));
  assert.equal(
    changed
      .split(/^---\r?$/m)
      .slice(2)
      .join('---'),
    scene
      .split(/^---\r?$/m)
      .slice(2)
      .join('---'),
  );

  const links = await page.evaluate(async (sourcePath) => {
    const app = globalThis.app;
    const plugin = app.plugins.plugins['thought-craft'];
    const source = app.vault.getAbstractFileByPath(sourcePath);
    const target = app.vault.getAbstractFileByPath('West/Shared.md');
    const original = plugin.entityIndex.getByPath(sourcePath);
    const relatedBefore = JSON.stringify(original.relations);
    await app.fileManager.renameFile(target, 'West/M16R Moved Shared.md');
    await plugin.repository.syncFile(target);
    const afterRename = await app.vault.read(source);
    await app.fileManager.processFrontMatter(source, (fields) => {
      fields.tc_related_notes = ['[[East/Shared]]'];
    });
    await plugin.repository.syncFile(source);
    const modified = plugin.entityIndex.getByPath(sourcePath);
    await plugin.openEntityFocus(modified.id);
    return {
      targetPath: target.path,
      linkResolver: app.metadataCache.getFirstLinkpathDest('East/Shared', sourcePath)?.path,
      relatedAfterRename: /\[\[.*M16R Moved Shared\]\]/.test(afterRename),
      uuidRelationsUnchanged: JSON.stringify(modified.relations) === relatedBefore,
      dataviewInstalled: Boolean(app.plugins.manifests?.dataview),
    };
  }, sourcePath);
  assert.equal(links.targetPath, 'West/M16R Moved Shared.md');
  assert.equal(links.linkResolver, 'East/Shared.md');
  assert.equal(links.uuidRelationsUnchanged, true);
  await page.getByText(/Stored tc_related_notes differs from the UUID relations/).waitFor();
  await page.screenshot({ path: join(folder, 'wikilink-divergence.png') });

  const syntax = await page.evaluate(async () => {
    const app = globalThis.app;
    const original = [
      '---',
      'value: 1 # M16R comment',
      'mapping: &m16r_anchor',
      '  a: 3',
      'alias: *m16r_anchor',
      '---',
      '',
      'M16R YAML fixture body.',
      '',
    ].join('\n');
    const file = await app.vault.create('M16R V1 YAML Probe.md', original);
    await app.fileManager.processFrontMatter(file, (frontmatter) => {
      frontmatter.value = 2;
    });
    const after = await app.vault.read(file);
    return { original, after };
  });
  await writeFile(join(folder, 'yaml-before.md'), syntax.original);
  await writeFile(join(folder, 'yaml-after.md'), syntax.after);
  return {
    fields,
    links,
    v1HostWriter: {
      keepsComment: syntax.after.includes('# M16R comment'),
      keepsNamedAnchor: syntax.after.includes('&m16r_anchor'),
      keepsBody: syntax.after.includes('M16R YAML fixture body.'),
    },
  };
}

export async function legacyYamlWrite(page, _vault, folder, requirePreservation = false) {
  const result = await page.evaluate(async () => {
    const app = globalThis.app;
    const repository = app.plugins.plugins['thought-craft'].repository;
    const index = app.plugins.plugins['thought-craft'].entityIndex;
    const id = globalThis.crypto.randomUUID();
    const target = index.getByPath('A promise at the orchard.md');
    const original = [
      '---',
      'bs_id: ' + id,
      'bs_type: location',
      'bs_workspace: default',
      'bs_status: exploring',
      'bs_created: 2026-11-20T00:00:00.000Z',
      'bs_updated: 2026-11-20T00:00:00.000Z',
      'foreign: &m16r_legacy # M16R legacy annotation',
      '  preserved: true',
      'alias: *m16r_legacy',
      '---',
      '',
      'Legacy repository fixture body.',
      '',
    ].join('\n');
    const file = await app.vault.create('M16R V1 relation ' + id + '.md', original);
    await repository.syncFile(file, true);
    let rejected;
    try {
      await repository.addRelation(id, { type: 'related-to', targetEntityId: target.id });
    } catch (error) {
      rejected = error.message;
    }
    const after = await app.vault.read(file);
    const relationAdded = index
      .getById(id)
      .relations.some((relation) => relation.targetEntityId === target.id);
    return { original, after, rejected, relationAdded };
  });
  await writeFile(join(folder, 'yaml-before.md'), result.original);
  await writeFile(join(folder, 'yaml-after.md'), result.after);
  assert.ok(result.relationAdded || /comment|anchor|alias/i.test(result.rejected ?? ''));
  if (requirePreservation) {
    assert.match(result.rejected, /comment|anchor|alias/i);
    assert.equal(result.relationAdded, false);
    assert.equal(result.after, result.original);
  }
  return {
    relationAdded: result.relationAdded,
    rejected: result.rejected,
    keptAlias: result.after.includes('*m16r_legacy'),
    keptComment: result.after.includes('# M16R legacy annotation'),
    keptAnchor: result.after.includes('&m16r_legacy'),
    keptBody: result.after.includes('Legacy repository fixture body.'),
  };
}
