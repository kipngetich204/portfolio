import { collection, doc, getDoc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { addAuditToBatch, diffFields, summarize } from '@/features/audit/auditService'
import type { Profile } from '@/types'

type Data = Record<string, unknown>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/* ------------------------------------------------------------------
   Profile (single document: profile/main)
   ------------------------------------------------------------------ */

export interface ProfileInput {
  name: string
  headline: string
  about: string
  focusAreas: string[]
  location?: string
  githubUrl?: string
  linkedinUrl?: string
  email?: string
}
export type ProfileErrors = Partial<Record<keyof ProfileInput, string>>

const PROFILE_KEYS = ['name', 'headline', 'about', 'focusAreas', 'location', 'githubUrl', 'linkedinUrl', 'email'] as const

export function normalizeProfile(input: ProfileInput): ProfileInput {
  return {
    name: input.name.trim(),
    headline: input.headline.trim(),
    about: input.about.trim(),
    focusAreas: input.focusAreas.map((a) => a.trim()).filter(Boolean),
    location: input.location?.trim() || undefined,
    githubUrl: input.githubUrl?.trim() || undefined,
    linkedinUrl: input.linkedinUrl?.trim() || undefined,
    email: input.email?.trim() || undefined,
  }
}

export function validateProfile(input: ProfileInput): ProfileErrors {
  const errors: ProfileErrors = {}
  if (!input.name) errors.name = 'Please enter your name.'
  else if (input.name.length > 100) errors.name = 'Keep the name under 100 characters.'

  if (!input.headline) errors.headline = 'Please enter a headline.'
  else if (input.headline.length > 200) errors.headline = 'Keep the headline under 200 characters.'

  if (!input.about) errors.about = 'Please write something about yourself.'
  else if (input.about.length > 3000) errors.about = 'Keep this under 3000 characters.'

  if (input.focusAreas.length > 6) errors.focusAreas = 'Use at most 6 focus areas.'
  else if (input.focusAreas.some((a) => a.length > 100)) errors.focusAreas = 'Keep each focus area under 100 characters.'

  if (input.location && input.location.length > 100) errors.location = 'Keep the location under 100 characters.'

  for (const key of ['githubUrl', 'linkedinUrl'] as const) {
    const value = input[key]
    if (value && (!isHttpUrl(value) || value.length > 300)) errors[key] = 'Enter a full link starting with http:// or https://.'
  }
  if (input.email && (!EMAIL_PATTERN.test(input.email) || input.email.length > 200)) errors.email = 'Enter a valid email address.'
  return errors
}

function pickProfile(source: Data): Data {
  const data: Data = {}
  for (const key of PROFILE_KEYS) data[key] = source[key]
  return data
}

export async function getProfileForEdit(): Promise<Profile | null> {
  const snapshot = await getDoc(doc(db, 'profile', 'main'))
  return snapshot.exists() ? (snapshot.data() as Profile) : null
}

/** Saves the profile. Returns false (and writes nothing) when nothing changed. */
export async function saveProfile(actorUid: string, rawInput: ProfileInput): Promise<boolean> {
  const input = normalizeProfile(rawInput)
  if (Object.keys(validateProfile(input)).length > 0) throw new Error('The profile has invalid fields.')

  const ref = doc(db, 'profile', 'main')
  const snapshot = await getDoc(ref)
  const exists = snapshot.exists()

  const changes = diffFields(exists ? pickProfile(snapshot.data()) : null, pickProfile(input as unknown as Data))
  if (!changes) return false

  const stored: Data = {}
  for (const key of PROFILE_KEYS) {
    const value = input[key]
    if (value !== undefined) stored[key] = value
  }

  const batch = writeBatch(db)
  batch.set(ref, { ...stored, updatedAt: serverTimestamp() })
  addAuditToBatch(batch, actorUid, {
    action: exists ? 'update' : 'create',
    entityType: 'profile',
    entityId: 'main',
    summary: summarize(exists ? 'update' : 'create', 'profile', input.name, changes),
    changes,
  })
  await batch.commit()
  return true
}

/* ------------------------------------------------------------------
   Skills, education and experience (ordered lists)
   ------------------------------------------------------------------ */

export type ItemKind = 'skill' | 'education' | 'experience'
export type ItemData = Record<string, string | number | undefined>
export type StoredItem = ItemData & { id: string }
export type ItemErrors = Record<string, string>

export interface FieldSpec {
  key: string
  label: string
  required: boolean
  max: number
  multiline?: boolean
  hint?: string
}

export interface KindConfig {
  title: string
  singular: string
  collection: string
  fields: FieldSpec[]
  label: (data: ItemData) => string
  subtitle: (data: ItemData) => string
}

export const ITEM_KINDS: Record<ItemKind, KindConfig> = {
  skill: {
    title: 'Skills',
    singular: 'skill',
    collection: 'skills',
    fields: [
      { key: 'name', label: 'Name', required: true, max: 60 },
      { key: 'group', label: 'Group', required: true, max: 60, hint: 'For example: Languages, Frontend, Tools.' },
    ],
    label: (d) => String(d.name ?? ''),
    subtitle: (d) => String(d.group ?? ''),
  },
  education: {
    title: 'Education',
    singular: 'education entry',
    collection: 'education',
    fields: [
      { key: 'qualification', label: 'Qualification', required: true, max: 120 },
      { key: 'institution', label: 'Institution', required: true, max: 120 },
      { key: 'period', label: 'Period', required: true, max: 40, hint: 'For example: 2021 - 2025.' },
      { key: 'description', label: 'Description (optional)', required: false, max: 1000, multiline: true },
    ],
    label: (d) => String(d.qualification ?? ''),
    subtitle: (d) => `${d.institution ?? ''} · ${d.period ?? ''}`,
  },
  experience: {
    title: 'Experience',
    singular: 'experience entry',
    collection: 'experience',
    fields: [
      { key: 'role', label: 'Role', required: true, max: 120 },
      { key: 'organization', label: 'Organization', required: true, max: 120 },
      { key: 'period', label: 'Period', required: true, max: 40 },
      { key: 'description', label: 'Description (optional)', required: false, max: 1000, multiline: true },
    ],
    label: (d) => String(d.role ?? ''),
    subtitle: (d) => `${d.organization ?? ''} · ${d.period ?? ''}`,
  },
}

function pickItem(kind: ItemKind, source: Data): Data {
  const data: Data = { order: source.order }
  for (const field of ITEM_KINDS[kind].fields) data[field.key] = source[field.key]
  return data
}

export function normalizeItem(kind: ItemKind, values: Record<string, string>, order: number): ItemData {
  const data: ItemData = { order }
  for (const field of ITEM_KINDS[kind].fields) {
    const value = (values[field.key] ?? '').trim()
    if (value) data[field.key] = value
  }
  return data
}

export function validateItem(kind: ItemKind, data: ItemData): ItemErrors {
  const errors: ItemErrors = {}
  for (const field of ITEM_KINDS[kind].fields) {
    const value = data[field.key]
    if (!value) {
      if (field.required) errors[field.key] = `Please enter ${field.label.toLowerCase()}.`
    } else if (String(value).length > field.max) {
      errors[field.key] = `Keep this under ${field.max} characters.`
    }
  }
  if (!Number.isInteger(data.order)) errors.order = 'Order must be a whole number.'
  return errors
}

export async function listItems(kind: ItemKind): Promise<StoredItem[]> {
  const snapshot = await getDocs(collection(db, ITEM_KINDS[kind].collection))
  return snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }) as StoredItem)
    .sort((a, b) => Number(a.order) - Number(b.order))
}

/**
 * Creates (id = null) or updates one item. Returns false when an update changed nothing.
 * Skills use their name as the document ID, like the seeded data; other kinds get a generated ID.
 */
export async function saveItem(
  actorUid: string,
  kind: ItemKind,
  id: string | null,
  values: Record<string, string>,
  order: number,
): Promise<boolean> {
  const cfg = ITEM_KINDS[kind]
  const data = normalizeItem(kind, values, order)
  if (Object.keys(validateItem(kind, data)).length > 0) throw new Error('Some fields are invalid.')

  const batch = writeBatch(db)

  if (id === null) {
    const newId = kind === 'skill' ? slugify(String(data.name)) : `${kind.slice(0, 3)}-${Date.now().toString(36)}`
    if (!newId) throw new Error('Please enter a name with letters or numbers.')
    const ref = doc(db, cfg.collection, newId)
    if ((await getDoc(ref)).exists()) throw new Error(`A ${cfg.singular} with this name already exists.`)

    batch.set(ref, data)
    addAuditToBatch(batch, actorUid, {
      action: 'create',
      entityType: kind,
      entityId: newId,
      summary: summarize('create', kind, cfg.label(data)),
      changes: diffFields(null, data),
    })
    await batch.commit()
    return true
  }

  const ref = doc(db, cfg.collection, id)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) throw new Error('This entry no longer exists.')

  const changes = diffFields(pickItem(kind, snapshot.data()), pickItem(kind, data))
  if (!changes) return false

  // set() replaces the whole document, so a cleared optional field really disappears.
  batch.set(ref, data)
  addAuditToBatch(batch, actorUid, {
    action: 'update',
    entityType: kind,
    entityId: id,
    summary: summarize('update', kind, cfg.label(data), changes),
    changes,
  })
  await batch.commit()
  return true
}

export async function deleteItem(actorUid: string, kind: ItemKind, id: string): Promise<void> {
  const cfg = ITEM_KINDS[kind]
  const ref = doc(db, cfg.collection, id)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) throw new Error('This entry no longer exists.')
  const existing = snapshot.data() as ItemData

  const batch = writeBatch(db)
  batch.delete(ref)
  addAuditToBatch(batch, actorUid, {
    action: 'delete',
    entityType: kind,
    entityId: id,
    summary: summarize('delete', kind, cfg.label(existing) || id),
    changes: diffFields(pickItem(kind, existing), null),
  })
  await batch.commit()
}