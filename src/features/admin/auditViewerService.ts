import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { AuditEntityType, AuditLog } from '@/types'

export const AUDIT_PAGE_SIZE = 25

export interface AuditFilters {
  entityType: AuditEntityType | ''
  /** Dates as yyyy-mm-dd from the date inputs, in the browser's local time. */
  from: string
  to: string
}

export interface AuditPage {
  logs: AuditLog[]
  /** Pass this back to get the next page. null means there are no more. */
  cursor: QueryDocumentSnapshot | null
}

export const ENTITY_LABELS: Record<AuditEntityType, string> = {
  project: 'Project',
  skill: 'Skill',
  profile: 'Profile',
  education: 'Education',
  experience: 'Experience',
  cv: 'CV',
  config: 'Configuration',
}

export const ACTION_LABELS: Record<AuditLog['action'], string> = {
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
  replace: 'Replaced',
}

/** Shows a stored value as readable text. Empty values are named, not left blank. */
export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '(empty)'
  if (typeof value === 'string') return value
  return JSON.stringify(value, null, 2)
}

export async function loadAuditPage(filters: AuditFilters, cursor: QueryDocumentSnapshot | null): Promise<AuditPage> {
  const constraints: QueryConstraint[] = []

  if (filters.entityType) constraints.push(where('entityType', '==', filters.entityType))
  if (filters.from) {
    constraints.push(where('timestamp', '>=', Timestamp.fromDate(new Date(`${filters.from}T00:00:00`))))
  }
  if (filters.to) {
    constraints.push(where('timestamp', '<=', Timestamp.fromDate(new Date(`${filters.to}T23:59:59.999`))))
  }

  constraints.push(orderBy('timestamp', 'desc'))
  if (cursor) constraints.push(startAfter(cursor))
  constraints.push(limit(AUDIT_PAGE_SIZE))

  const snapshot = await getDocs(query(collection(db, 'auditLogs'), ...constraints))
  const logs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditLog)
  const last = snapshot.docs[snapshot.docs.length - 1] ?? null

  return { logs, cursor: snapshot.docs.length === AUDIT_PAGE_SIZE ? last : null }
}