import {
  createCustomProperty,
  withPropertyValue,
  type CustomProperty,
  type NewProperty,
  type PropertyValue,
} from '../../domain/custom-property';
import type { PropertySchema, ResolvedSchemaField } from '../../domain/property-schema';
import { isRecord } from '../../shared/record';
import { propertyFromDefinition, serializeProperty } from '../property-mapper';
import { writeSchemaValue } from '../schema-value-mapper';
import { isDeepStrictEqual } from './equality';
import type { Fields } from './markdown';
import {
  assertNativeBinding,
  markdownKeyIsAllowed,
  nativeBindingCounts,
  nativeType,
  owns,
  type NativeClaim,
} from './properties';

function editableTable(fields: Fields, key: string): Fields {
  const raw = fields[key];
  if (raw === undefined) return {};
  if (!isRecord(raw)) throw new Error(`Review ${key} in Markdown before editing this property.`);
  return { ...raw };
}

function checkNewKey(fields: Fields, key: string): void {
  if (!markdownKeyIsAllowed(key)) throw new Error(`Choose a valid native Markdown key: ${key}.`);
  if (
    nativeBindingCounts(fields).has(key) ||
    Object.keys(fields).some((item) => item.toLowerCase() === key)
  ) {
    throw new Error(
      `Native key ${key} already belongs to a field in this note. Choose another key.`,
    );
  }
}

export function addNativeProperty(fields: Fields, input: NewProperty): NativeClaim {
  const definitions = editableTable(fields, 'tc_properties');
  const property = createCustomProperty(input, Object.keys(definitions));
  const native = input.markdownKey ?? property.key;
  checkNewKey(fields, native);
  const { value, ...definition } = serializeProperty(property);
  definitions[property.key] = { ...definition, markdown_key: native };
  fields.tc_properties = definitions;
  fields[native] = value;
  return { key: native, type: nativeType(property.type) };
}

export function editNativeProperty(
  fields: Fields,
  expected: CustomProperty,
  value?: PropertyValue,
): void {
  const definitions = editableTable(fields, 'tc_properties');
  const definition = definitions[expected.key];
  if (!isRecord(definition)) throw new Error('This property is no longer available.');
  const native = definition.markdown_key;
  assertNativeBinding(fields, native);
  const property = propertyFromDefinition(expected.key, { ...definition, value: fields[native] });
  if (!property || !isDeepStrictEqual(serializeProperty(property), serializeProperty(expected))) {
    throw new Error('This property changed elsewhere. Review the note and try again.');
  }
  if (value !== undefined) {
    fields[native] = withPropertyValue(property, value).value;
  } else {
    delete fields[native];
    delete definitions[expected.key];
    fields.tc_properties = definitions;
  }
}

export function editNativeSchemaValue(
  fields: Fields,
  expected: ResolvedSchemaField,
  schema: PropertySchema,
  value: PropertyValue | undefined,
): NativeClaim | undefined {
  const bindings = editableTable(fields, 'tc_schema_keys');
  const configured = schema.markdownKey ?? schema.key;
  const existing = bindings[schema.key];
  const validation: Fields = {};
  if (owns(bindings, schema.key)) {
    assertNativeBinding(fields, existing);
    if (existing !== configured) {
      throw new Error(`The stored binding ${existing} differs from the schema key ${configured}.`);
    }
    if (owns(fields, existing)) validation.bs_schema_values = { [schema.key]: fields[existing] };
  }
  writeSchemaValue(validation, expected, schema, value);
  if (value === undefined) {
    if (typeof existing === 'string') {
      delete fields[existing];
      delete bindings[schema.key];
      fields.tc_schema_keys = bindings;
    }
    return undefined;
  }
  const newValue = !owns(fields, configured);
  if (typeof existing !== 'string') checkNewKey(fields, configured);
  bindings[schema.key] = configured;
  fields.tc_schema_keys = bindings;
  fields[configured] = value;
  return newValue ? { key: configured, type: nativeType(schema.type) } : undefined;
}
