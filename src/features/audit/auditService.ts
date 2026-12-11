import { collection, doc, serverTimestamp, type WriteBatch } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { AuditAction, AuditEntityType, AuditFieldChange } from '@/types'

/**
 * Audit records are written in the same batch as the change they describe,
 * so either both are saved or neither is. The fields below match what
 * firestore.rules accepts for /auditLogs, so adding a field here means
 * changing the rules too.
 */

export interface AuditDraft {
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  summary: string
  changes?: Record<string, AuditFieldChange>
}

// Bookkeeping fields that change on every save and say nothing about content.
const IGNORED_FIELDS = new Set(['id', 'createdAt', 'updatedAt'])

const SUMMARY_MAX = 500
const ENTITY_ID_MAX = 200

type Data = Record<string, unknown>

function isPlainObject(value: unknown): value is Data {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
}

function isEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => isEqual(item, b[i]))
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    return [...keys].every((key) => isEqual(a[key], b[key]))
  }
  return false
}

/** Firestore rejects undefined, so replace it with null (recursively). */
function clean(value: unknown): unknown {
  if (value === undefined) return null
  if (Array.isArray(value)) return value.map(clean)
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, clean(v)]))
  }
  return value
}

/**
 * Lists the fields whose values differ between `before` and `after`.
 * Pass null for `before` on creation, and null for `after` on deletion.
 * Returns undefined when nothing changed, so callers can skip saving.
 */
export function diffFields(before: Data | null, after: Data | null): Record<string, AuditFieldChange> | undefined {
  const from = before ?? {}
  const to = after ?? {}
  const keys = new Set([...Object.keys(from), ...Object.keys(to)])
  const changes: Record<string, AuditFieldChange> = {}

  for (const key of keys) {
    if (IGNORED_FIELDS.has(key)) continue
    if (!isEqual(from[key], to[key])) {
      changes[key] = { before: clean(from[key]), after: clean(to[key]) }
    }
  }

  return Object.keys(changes).length > 0 ? changes : undefined
}

/**
 * Builds a short human-readable summary, e.g.
 *   Updated project "My App": title, summary
 */
export function summarize(
  action: AuditAction,
  entityType: AuditEntityType,
  label: string,
  changes?: Record<string, AuditFieldChange>,
): string {
  const verb: Record<AuditAction, string> = {
    create: 'Created',
    update: 'Updated',
    delete: 'Deleted',
    replace: 'Replaced',
  }
  const fields = action === 'update' && changes ? `: ${Object.keys(changes).join(', ')}` : ''
  const text = `${verb[action]} ${entityType} "${label}"${fields}`
  return text.length > SUMMARY_MAX ? `${text.slice(0, SUMMARY_MAX - 3)}...` : text
}

/**
 * Adds an audit record to a batch. Call this in the same batch as the content
 * change. Returns the new record's ID. The timestamp is set by the server, and
 * the rules require the actor to be the signed-in user, so neither can be faked.
 */
export function addAuditToBatch(batch: WriteBatch, actorUid: string, draft: AuditDraft): string {
  if (!draft.entityId) throw new Error('Audit record needs an entityId.')

  const ref = doc(collection(db, 'auditLogs'))
  batch.set(ref, {
    timestamp: serverTimestamp(),
    actorUid,
    action: draft.action,
    entityType: draft.entityType,
    entityId: draft.entityId.slice(0, ENTITY_ID_MAX),
    summary: draft.summary.slice(0, SUMMARY_MAX),
    ...(draft.changes ? { changes: draft.changes } : {}),
  })
  return ref.id
}