import { BadRequestException } from '@nestjs/common';

/**
 * Server-side field lock per workflow status (ttnb#386 / V2-09).
 *
 * A WorkflowStatus may declare `editableFields` in its PropertiesJSON
 * (array of field names, or field descriptors with name/key + editable).
 * When declared, update payloads may only change those fields. When not
 * declared, the legacy boolean `editable` flag governs (handled by callers).
 *
 * Keys that are not document fields (routing/meta/nested collections) are
 * ignored here; nested collection editing stays governed by the parent
 * being editable at all.
 */
const META_KEYS = new Set([
  'id',
  'TransactionNodeID',
  'TransactionTypeID',
  'transitionId',
  'Details',
  'Requests',
  'Advances',
  'payload',
]);

export function getEditableFieldNames(
  statusProperties: any,
): string[] | null {
  if (!statusProperties || typeof statusProperties !== 'object') return null;

  const raw =
    statusProperties.editableFields ?? statusProperties.fields ?? null;
  if (!Array.isArray(raw)) return null;

  const names: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      names.push(item);
    } else if (item && typeof item === 'object') {
      const name = item.name || item.key || item.field;
      const editable = item.editable;
      if (name && editable !== false) names.push(String(name));
    }
  }
  return names;
}

export function assertEditableFields(
  payload: Record<string, any>,
  statusProperties: any,
): void {
  const allowed = getEditableFieldNames(statusProperties);
  if (!allowed) return;

  const allowedSet = new Set(allowed);
  const violated = Object.keys(payload || {}).filter(
    (key) => !META_KEYS.has(key) && !allowedSet.has(key),
  );
  if (violated.length > 0) {
    throw new BadRequestException(
      `Không được sửa các trường ${violated.join(', ')} ở trạng thái hiện tại`,
    );
  }
}
