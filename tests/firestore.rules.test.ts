import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  addDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const rules = readFileSync('firestore.rules', 'utf8')

// Read the owner UID from the rules file itself so the tests always match it.
const uidMatch = rules.match(/request\.auth\.uid == '([^']+)'/)
const OWNER_UID = uidMatch?.[1] ?? ''
if (!OWNER_UID || OWNER_UID === 'REPLACE_WITH_OWNER_UID') {
  throw new Error('Put your real owner UID into firestore.rules before running these tests.')
}

let testEnv: RulesTestEnvironment

const anon = () => testEnv.unauthenticatedContext().firestore()
const stranger = () => testEnv.authenticatedContext('some-other-user').firestore()
const owner = () => testEnv.authenticatedContext(OWNER_UID).firestore()

const days = (n: number) => Timestamp.fromMillis(Date.now() + n * 24 * 60 * 60 * 1000)

const validEvent = () => ({
  type: 'page_view',
  sessionId: 'abcd1234efgh',
  path: '/',
  timestamp: serverTimestamp(),
  expireAt: days(90),
})

const validAudit = () => ({
  timestamp: serverTimestamp(),
  actorUid: OWNER_UID,
  action: 'create',
  entityType: 'project',
  entityId: 'p1',
  summary: 'Created project',
})

const validMessage = () => ({
  name: 'Jane',
  email: 'jane@example.com',
  message: 'Hello there',
  createdAt: serverTimestamp(),
  read: false,
})

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-portfolio',
    firestore: { rules, host: '127.0.0.1', port: 8080 },
  })
})

afterAll(async () => {
  await testEnv.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  // Seed data, bypassing the rules
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'projects/pub'), { title: 'Public', published: true })
    await setDoc(doc(db, 'projects/draft'), { title: 'Draft', published: false })
    await setDoc(doc(db, 'profile/main'), { name: 'Brian' })
    await setDoc(doc(db, 'events/e1'), { ...validEvent(), timestamp: Timestamp.now() })
    await setDoc(doc(db, 'auditLogs/a1'), { ...validAudit(), timestamp: Timestamp.now() })
    await setDoc(doc(db, 'messages/m1'), { ...validMessage(), createdAt: Timestamp.now() })
  })
})

describe('public content', () => {
  it('lets anyone read a published project', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'projects/pub')))
  })
  it('hides draft projects from visitors', async () => {
    await assertFails(getDoc(doc(anon(), 'projects/draft')))
  })
  it('rejects an unfiltered project listing by visitors', async () => {
    await assertFails(getDocs(collection(anon(), 'projects')))
  })
  it('allows a visitor listing filtered to published projects', async () => {
    await assertSucceeds(
      getDocs(query(collection(anon(), 'projects'), where('published', '==', true))),
    )
  })
  it('lets the owner read drafts', async () => {
    await assertSucceeds(getDoc(doc(owner(), 'projects/draft')))
  })
  it('lets anyone read the profile', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'profile/main')))
  })
  it('blocks visitors from writing content', async () => {
    await assertFails(setDoc(doc(anon(), 'projects/x'), { title: 'x', published: true }))
    await assertFails(setDoc(doc(anon(), 'profile/main'), { name: 'Hacked' }))
  })
  it('blocks signed-in non-owners from writing content', async () => {
    await assertFails(setDoc(doc(stranger(), 'projects/x'), { title: 'x', published: true }))
  })
  it('lets the owner write content', async () => {
    await assertSucceeds(setDoc(doc(owner(), 'projects/new'), { title: 'New', published: false }))
  })
})

describe('visitor events', () => {
  it('lets a visitor create a valid event', async () => {
    await assertSucceeds(addDoc(collection(anon(), 'events'), validEvent()))
  })
  it('accepts valid project_view and external_link_click events', async () => {
    await assertSucceeds(
      addDoc(collection(anon(), 'events'), { ...validEvent(), type: 'project_view', projectId: 'p1' }),
    )
    await assertSucceeds(
      addDoc(collection(anon(), 'events'), { ...validEvent(), type: 'external_link_click', target: 'github' }),
    )
  })
  it('rejects an unknown event type', async () => {
    await assertFails(addDoc(collection(anon(), 'events'), { ...validEvent(), type: 'hack' }))
  })
  it('rejects extra fields such as an IP address', async () => {
    await assertFails(addDoc(collection(anon(), 'events'), { ...validEvent(), ip: '1.2.3.4' }))
  })
  it('rejects a project_view without projectId', async () => {
    await assertFails(addDoc(collection(anon(), 'events'), { ...validEvent(), type: 'project_view' }))
  })
  it('rejects a client-made timestamp', async () => {
    await assertFails(
      addDoc(collection(anon(), 'events'), { ...validEvent(), timestamp: Timestamp.fromMillis(1000) }),
    )
  })
  it('rejects an expiry beyond the 91-day limit', async () => {
    await assertFails(addDoc(collection(anon(), 'events'), { ...validEvent(), expireAt: days(200) }))
  })
  it('rejects an invalid link target', async () => {
    await assertFails(
      addDoc(collection(anon(), 'events'), { ...validEvent(), type: 'external_link_click', target: 'evil' }),
    )
  })
  it('hides events from visitors and non-owners', async () => {
    await assertFails(getDoc(doc(anon(), 'events/e1')))
    await assertFails(getDoc(doc(stranger(), 'events/e1')))
  })
  it('lets the owner read events', async () => {
    await assertSucceeds(getDoc(doc(owner(), 'events/e1')))
  })
  it('never allows updating or deleting events, even for the owner', async () => {
    await assertFails(updateDoc(doc(owner(), 'events/e1'), { path: '/x' }))
    await assertFails(deleteDoc(doc(owner(), 'events/e1')))
    await assertFails(deleteDoc(doc(anon(), 'events/e1')))
  })
})

describe('audit logs', () => {
  it('lets the owner create a valid audit record', async () => {
    await assertSucceeds(addDoc(collection(owner(), 'auditLogs'), validAudit()))
  })
  it('blocks visitors and non-owners from creating audit records', async () => {
    await assertFails(addDoc(collection(anon(), 'auditLogs'), validAudit()))
    await assertFails(addDoc(collection(stranger(), 'auditLogs'), validAudit()))
  })
  it('rejects an audit record naming a different actor', async () => {
    await assertFails(addDoc(collection(owner(), 'auditLogs'), { ...validAudit(), actorUid: 'someone-else' }))
  })
  it('rejects an invalid action', async () => {
    await assertFails(addDoc(collection(owner(), 'auditLogs'), { ...validAudit(), action: 'explode' }))
  })
  it('is append-only, even for the owner', async () => {
    await assertFails(updateDoc(doc(owner(), 'auditLogs/a1'), { summary: 'tampered' }))
    await assertFails(deleteDoc(doc(owner(), 'auditLogs/a1')))
  })
  it('is readable by the owner only', async () => {
    await assertSucceeds(getDoc(doc(owner(), 'auditLogs/a1')))
    await assertFails(getDoc(doc(anon(), 'auditLogs/a1')))
    await assertFails(getDoc(doc(stranger(), 'auditLogs/a1')))
  })
})

describe('contact messages', () => {
  it('lets a visitor send a valid message', async () => {
    await assertSucceeds(addDoc(collection(anon(), 'messages'), validMessage()))
  })
  it('rejects a message created as already read', async () => {
    await assertFails(addDoc(collection(anon(), 'messages'), { ...validMessage(), read: true }))
  })
  it('rejects an invalid email', async () => {
    await assertFails(addDoc(collection(anon(), 'messages'), { ...validMessage(), email: 'not-an-email' }))
  })
  it('rejects an empty or oversized message', async () => {
    await assertFails(addDoc(collection(anon(), 'messages'), { ...validMessage(), message: '' }))
    await assertFails(addDoc(collection(anon(), 'messages'), { ...validMessage(), message: 'x'.repeat(2001) }))
  })
  it('rejects extra fields', async () => {
    await assertFails(addDoc(collection(anon(), 'messages'), { ...validMessage(), admin: true }))
  })
  it('hides messages from visitors and non-owners', async () => {
    await assertFails(getDoc(doc(anon(), 'messages/m1')))
    await assertFails(getDoc(doc(stranger(), 'messages/m1')))
  })
  it('lets the owner read and mark messages as read', async () => {
    await assertSucceeds(getDoc(doc(owner(), 'messages/m1')))
    await assertSucceeds(updateDoc(doc(owner(), 'messages/m1'), { read: true }))
  })
  it('stops the owner editing message content', async () => {
    await assertFails(updateDoc(doc(owner(), 'messages/m1'), { message: 'edited' }))
  })
  it('blocks visitors from updating or deleting messages', async () => {
    await assertFails(updateDoc(doc(anon(), 'messages/m1'), { read: true }))
    await assertFails(deleteDoc(doc(anon(), 'messages/m1')))
  })
})

describe('default deny', () => {
  it('denies access to collections that have no rule', async () => {
    await assertFails(getDoc(doc(anon(), 'secrets/x')))
    await assertFails(getDoc(doc(owner(), 'secrets/x')))
    await assertFails(setDoc(doc(owner(), 'secrets/x'), { a: 1 }))
  })
})