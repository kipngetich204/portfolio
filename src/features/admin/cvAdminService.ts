import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { addAuditToBatch, summarize } from '@/features/audit/auditService'

/**
 * The free plan has no file storage, so the CV is a static PDF in /public/cv/.
 * This service records which file is current and writes the audit record.
 * The file itself is replaced through Git and a deploy.
 */

export interface CurrentCv {
  fileName: string
  downloadUrl: string
}

const FILE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,98}\.pdf$/i
const NOTE_MAX = 200

export function validateCvFileName(fileName: string): string | null {
  if (!fileName) return 'Please enter the file name.'
  if (!FILE_PATTERN.test(fileName)) {
    return 'Use letters, numbers, dots, hyphens or underscores, ending in .pdf (no spaces or folders).'
  }
  return null
}

export function validateNote(note: string): string | null {
  return note.length > NOTE_MAX ? `Keep the note under ${NOTE_MAX} characters.` : null
}

export async function getCurrentCv(): Promise<CurrentCv | null> {
  const snapshot = await getDoc(doc(db, 'config', 'cv'))
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  return { fileName: String(data.fileName ?? ''), downloadUrl: String(data.downloadUrl ?? '') }
}

/**
 * Checks that /cv/<fileName> is really being served as a PDF.
 * A missing file on a single-page app usually returns the home page instead
 * of an error, so the content type is checked, not just the status code.
 */
export async function checkCvFile(fileName: string): Promise<'ok' | 'not-pdf' | 'unreachable'> {
  try {
    const response = await fetch(`/cv/${fileName}`, { cache: 'no-store' })
    const type = response.headers.get('content-type') ?? ''
    return response.ok && type.includes('application/pdf') ? 'ok' : 'not-pdf'
  } catch {
    return 'unreachable'
  }
}

/**
 * Records that the CV was replaced. A record is written even if the file name
 * is unchanged, because replacing the contents under the same name is the
 * most common case. Refuses to record a file that is not being served.
 */
export async function recordCvReplacement(actorUid: string, fileName: string, note: string): Promise<void> {
  const fileError = validateCvFileName(fileName)
  const noteError = validateNote(note)
  if (fileError || noteError) throw new Error(fileError ?? noteError ?? 'Invalid input.')

  const check = await checkCvFile(fileName)
  if (check === 'not-pdf') {
    throw new Error(
      `/cv/${fileName} is not being served as a PDF. Put the file in public/cv/ and make sure it is deployed (or running locally) first.`,
    )
  }
  if (check === 'unreachable') throw new Error('Could not check the file. Please check your connection and try again.')

  const ref = doc(db, 'config', 'cv')
  const existing = await getDoc(ref)
  const previousName = existing.exists() ? String(existing.data().fileName ?? '') : null

  const batch = writeBatch(db)
  batch.set(ref, { fileName, downloadUrl: `/cv/${fileName}`, updatedAt: serverTimestamp() })
  addAuditToBatch(batch, actorUid, {
    action: existing.exists() ? 'replace' : 'create',
    entityType: 'cv',
    entityId: 'cv',
    summary: summarize(existing.exists() ? 'replace' : 'create', 'cv', fileName) + (note ? ` (${note})` : ''),
    changes:
      previousName !== null && previousName !== fileName
        ? { fileName: { before: previousName, after: fileName } }
        : undefined,
  })
  await batch.commit()
}