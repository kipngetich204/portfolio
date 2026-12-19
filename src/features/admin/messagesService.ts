import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  updateDoc,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { ContactMessage } from '@/types'

export const MESSAGE_PAGE_SIZE = 50

export interface MessagePage {
  messages: ContactMessage[]
  /** Pass this back to get the next page. null means there are no more. */
  cursor: QueryDocumentSnapshot | null
}

export async function loadMessagePage(cursor: QueryDocumentSnapshot | null): Promise<MessagePage> {
  const constraints = [orderBy('createdAt', 'desc'), ...(cursor ? [startAfter(cursor)] : []), limit(MESSAGE_PAGE_SIZE)]
  const snapshot = await getDocs(query(collection(db, 'messages'), ...constraints))

  const messages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as ContactMessage)
  const last = snapshot.docs[snapshot.docs.length - 1] ?? null
  return { messages, cursor: snapshot.docs.length === MESSAGE_PAGE_SIZE ? last : null }
}

/** The rules allow the owner to change only this one field of a message. */
export async function setMessageRead(id: string, read: boolean): Promise<void> {
  await updateDoc(doc(db, 'messages', id), { read })
}

export async function deleteMessage(id: string): Promise<void> {
  await deleteDoc(doc(db, 'messages', id))
}

/**
 * Returns a mailto link only for addresses that are plainly safe. The rules
 * accept looser addresses than the contact form does, so a message written
 * straight to the database could hold an address with "?cc=..." in it, which
 * would add extra recipients to a mail link. Such addresses show as plain text.
 */
export function safeMailto(email: string): string | null {
  return /^[^\s@?&#%<>"',;:\\]+@[^\s@?&#%<>"',;:\\]+\.[^\s@?&#%<>"',;:\\]+$/.test(email) ? `mailto:${email}` : null
}