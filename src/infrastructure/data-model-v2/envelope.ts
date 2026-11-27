import { isUuid } from '../../shared/metadata-validation';
import { isRecord } from '../../shared/record';
import { isDeepStrictEqual } from './equality';
import type { Fields } from './markdown';
import { owns } from './properties';

export const renamedKeys = [
  ['bs_id', 'tc_id'],
  ['bs_type', 'tc_type'],
  ['bs_workspace', 'tc_workspace'],
  ['bs_status', 'tc_status'],
  ['bs_created', 'tc_created'],
  ['bs_updated', 'tc_updated'],
  ['bs_relations', 'tc_relations'],
  ['bs_story', 'tc_story'],
] as const;
export const legacyKeys = [...renamedKeys.map(([key]) => key), 'bs_properties', 'bs_schema_values'];
const nativeBindings = ['tc_properties', 'tc_schema_keys', 'tc_related_notes'];
const nativeKeys = [...renamedKeys.map(([, key]) => key), ...nativeBindings, 'tc_data_version'];

export function identityClaims(fields: unknown): string[] {
  if (!isRecord(fields)) return [];
  return [...new Set([fields.bs_id, fields.tc_id].filter(isUuid).map((id) => id.toLowerCase()))];
}

export function noteFormat(fields: Fields): 'ordinary' | 'v1' | 'v2' | 'mixed' {
  const legacy = legacyKeys.some((key) => owns(fields, key));
  const native = nativeKeys.some((key) => owns(fields, key));
  if (!native) return legacy ? 'v1' : 'ordinary';
  return !legacy && fields.tc_data_version === 2 ? 'v2' : 'mixed';
}

export function legacyEnvelope(fields: Fields): Fields {
  const legacy = { ...fields };
  for (const [old, current] of renamedKeys) {
    if (!owns(fields, current)) continue;
    if (owns(fields, old) && !isDeepStrictEqual(fields[old], fields[current])) {
      throw new Error(`Contradictory fields: ${old} and ${current}.`);
    }
    legacy[old] = fields[current];
  }
  return legacy;
}

export function assertSupportedEnvelope(fields: Fields, state: string): void {
  if (owns(fields, 'tc_data_version') && fields.tc_data_version !== 2) {
    throw new Error('Unsupported tc_data_version.');
  }
  if (
    state === 'mixed' &&
    (!legacyKeys.some((key) => owns(fields, key)) ||
      nativeBindings.some((key) => owns(fields, key)))
  ) {
    throw new Error('Partial conversion or reserved V2 fields require manual review.');
  }
}
