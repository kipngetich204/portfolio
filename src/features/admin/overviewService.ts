import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { StoredEvent } from '@/features/admin/activityService'
import type { AuditLog } from '@/types'

const DAY_MS = 86_400_000

/** How many messages have not been read yet. A count query, so no documents are downloaded. */
export async function getUnreadMessageCount(): Promise<number> {
  const snapshot = await getCountFromServer(query(collection(db, 'messages'), where('read', '==', false)))
  return snapshot.data().count
}

/** How many visitor events were recorded in the last N days. */
export async function getEventCountSince(days: number): Promise<number> {
  const since = Timestamp.fromMillis(Date.now() - days * DAY_MS)
  const snapshot = await getCountFromServer(query(collection(db, 'events'), where('timestamp', '>=', since)))
  return snapshot.data().count
}

export async function getRecentEvents(count: number): Promise<StoredEvent[]> {
  const snapshot = await getDocs(query(collection(db, 'events'), orderBy('timestamp', 'desc'), limit(count)))
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as StoredEvent)
}

export async function getRecentChanges(count: number): Promise<AuditLog[]> {
  const snapshot = await getDocs(query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(count)))
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditLog)
}