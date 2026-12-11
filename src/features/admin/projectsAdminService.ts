import { collection, doc, getDoc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { addAuditToBatch, diffFields, summarize } from '@/features/audit/auditService'
import type { NewProject, Project } from '@/types'

/**
 * Owner-only project management. Every write also writes an audit record in
 * the same batch, so a change and its history are saved together or not at all.
 * The slug is the document ID, so it cannot be changed after creation.
 */

export type ProjectInput = Omit<NewProject, 'slug'>
export type ProjectErrors = Partial<Record<keyof NewProject, string>>

const projectsRef = collection(db, 'projects')

const LIMITS = { title: 120, summary: 300, longText: 5000, url: 300, category: 60, tag: 40, tags: 20 } as const
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const EDITABLE_KEYS = [
  'title',
  'summary',
  'category',
  'techTags',
  'status',
  'objective',
  'architecture',
  'decisions',
  'challenges',
  'outcome',
  'repoUrl',
  'demoUrl',
  'featured',
  'published',
  'order',
] as const

type Data = Record<string, unknown>

/* ------------------------------------------------------------------
   Validation and cleaning
   ------------------------------------------------------------------ */

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

/** Trims text, drops empty or duplicate tags and turns empty optional links into undefined. */
export function normalizeInput(input: ProjectInput): ProjectInput {
  const tags = [...new Set(input.techTags.map((t) => t.trim()).filter(Boolean))]
  return {
    ...input,
    title: input.title.trim(),
    summary: input.summary.trim(),
    category: input.category.trim(),
    techTags: tags,
    objective: input.objective.trim(),
    architecture: input.architecture.trim(),
    decisions: input.decisions.trim(),
    challenges: input.challenges.trim(),
    outcome: input.outcome.trim(),
    repoUrl: input.repoUrl?.trim() || undefined,
    demoUrl: input.demoUrl?.trim() || undefined,
  }
}
/** Converts a stored project back into editable form input (used by toggles and the edit form). */
export function projectToInput(project: Project): ProjectInput {
  return {
    title: project.title,
    summary: project.summary,
    category: project.category,
    techTags: project.techTags,
    status: project.status,
    objective: project.objective,
    architecture: project.architecture,
    decisions: project.decisions,
    challenges: project.challenges,
    outcome: project.outcome,
    repoUrl: project.repoUrl,
    demoUrl: project.demoUrl,
    featured: project.featured,
    published: project.published,
    order: project.order,
  }
}


export function validateProject(slug: string | null, input: ProjectInput): ProjectErrors {
  const errors: ProjectErrors = {}

  if (slug !== null) {
    if (!slug) errors.slug = 'Please enter a slug.'
    else if (!SLUG_PATTERN.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only.'
    else if (slug.length > 80) errors.slug = 'Please keep the slug under 80 characters.'
  }

  if (!input.title) errors.title = 'Please enter a title.'
  else if (input.title.length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`

  if (!input.summary) errors.summary = 'Please enter a summary.'
  else if (input.summary.length > LIMITS.summary) errors.summary = `Keep the summary under ${LIMITS.summary} characters.`

  if (!input.category) errors.category = 'Please enter a category.'
  else if (input.category.length > LIMITS.category) errors.category = `Keep the category under ${LIMITS.category} characters.`

  if (input.techTags.length === 0) errors.techTags = 'Add at least one technology.'
  else if (input.techTags.length > LIMITS.tags) errors.techTags = `Use at most ${LIMITS.tags} technologies.`
  else if (input.techTags.some((t) => t.length > LIMITS.tag)) errors.techTags = `Keep each technology under ${LIMITS.tag} characters.`

  for (const key of ['objective', 'architecture', 'decisions', 'challenges', 'outcome'] as const) {
    if (input[key].length > LIMITS.longText) errors[key] = `Keep this under ${LIMITS.longText} characters.`
  }

  for (const key of ['repoUrl', 'demoUrl'] as const) {
    const value = input[key]
    if (value && (!isHttpUrl(value) || value.length > LIMITS.url)) errors[key] = 'Enter a full link starting with http:// or https://.'
  }

  if (!Number.isInteger(input.order)) errors.order = 'Order must be a whole number.'

  return errors
}

/** The editable fields only, without undefined values (Firestore rejects those). */
function toStored(input: ProjectInput): Data {
  const data: Data = {}
  for (const key of EDITABLE_KEYS) {
    const value = input[key]
    if (value !== undefined) data[key] = value
  }
  return data
}

function pickEditable(source: Data): Data {
  const data: Data = {}
  for (const key of EDITABLE_KEYS) data[key] = source[key]
  return data
}

/* ------------------------------------------------------------------
   Reads (the owner sees drafts too)
   ------------------------------------------------------------------ */

export async function listAllProjects(): Promise<Project[]> {
  const snapshot = await getDocs(projectsRef)
  return snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }) as Project)
    .sort((a, b) => a.order - b.order)
}

export async function getProjectForEdit(id: string): Promise<Project | null> {
  const snapshot = await getDoc(doc(projectsRef, id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as Project) : null
}

/* ------------------------------------------------------------------
   Writes (each one saves an audit record in the same batch)
   ------------------------------------------------------------------ */

/** Creates a project. Throws if the slug is taken or the input is invalid. */
export async function createProject(actorUid: string, slug: string, rawInput: ProjectInput): Promise<void> {
  const input = normalizeInput(rawInput)
  const errors = validateProject(slug, input)
  if (Object.keys(errors).length > 0) throw new Error('The project has invalid fields.')

  const ref = doc(projectsRef, slug)
  if ((await getDoc(ref)).exists()) throw new Error('A project with this slug already exists.')

  const stored = toStored(input)
  const batch = writeBatch(db)

  batch.set(ref, { slug, ...stored, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  addAuditToBatch(batch, actorUid, {
    action: 'create',
    entityType: 'project',
    entityId: slug,
    summary: summarize('create', 'project', input.title),
    changes: diffFields(null, stored),
  })

  await batch.commit()
}

/**
 * Updates a project. Returns false (and writes nothing) when no field changed,
 * so saving without edits does not add noise to the history.
 */
export async function updateProject(actorUid: string, id: string, rawInput: ProjectInput): Promise<boolean> {
  const input = normalizeInput(rawInput)
  const errors = validateProject(null, input)
  if (Object.keys(errors).length > 0) throw new Error('The project has invalid fields.')

  const ref = doc(projectsRef, id)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) throw new Error('This project no longer exists.')
  const existing = snapshot.data()

  const changes = diffFields(pickEditable(existing), pickEditable(input as unknown as Data))
  if (!changes) return false

  const batch = writeBatch(db)
  // set() replaces the whole document, so a link the owner cleared really disappears.
  batch.set(ref, {
    slug: existing.slug ?? id,
    ...toStored(input),
    createdAt: existing.createdAt,
    updatedAt: serverTimestamp(),
  })
  addAuditToBatch(batch, actorUid, {
    action: 'update',
    entityType: 'project',
    entityId: id,
    summary: summarize('update', 'project', input.title, changes),
    changes,
  })

  await batch.commit()
  return true
}

/** Deletes a project. The audit record keeps its last values, so nothing is lost from the history. */
export async function deleteProject(actorUid: string, id: string): Promise<void> {
  const ref = doc(projectsRef, id)
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) throw new Error('This project no longer exists.')
  const existing = snapshot.data()

  const batch = writeBatch(db)
  batch.delete(ref)
  addAuditToBatch(batch, actorUid, {
    action: 'delete',
    entityType: 'project',
    entityId: id,
    summary: summarize('delete', 'project', String(existing.title ?? id)),
    changes: diffFields(pickEditable(existing), null),
  })

  await batch.commit()
}