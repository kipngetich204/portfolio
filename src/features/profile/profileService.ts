import { collection, doc, getDoc, getDocs, orderBy, query } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Education, Experience, Profile, Skill } from '@/types'

/**
 * Read-only access to the public profile content.
 * (Admin editing lives in a separate service later.)
 */

/** The single profile document (profile/main), or null if it has not been created yet. */
export async function getProfile(): Promise<Profile | null> {
  const snapshot = await getDoc(doc(db, 'profile', 'main'))
  return snapshot.exists() ? (snapshot.data() as Profile) : null
}

/** All skills in display order. */
export async function getSkills(): Promise<Skill[]> {
  const snapshot = await getDocs(query(collection(db, 'skills'), orderBy('order')))
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Skill)
}

/** Skills grouped for display, e.g. { Languages: [...], Frontend: [...] }. Group order follows first appearance. */
export function groupSkills(skills: Skill[]): Record<string, Skill[]> {
  const groups: Record<string, Skill[]> = {}
  for (const skill of skills) {
    if (!groups[skill.group]) groups[skill.group] = []
    groups[skill.group].push(skill)
  }
  return groups
}

export async function getEducation(): Promise<Education[]> {
  const snapshot = await getDocs(query(collection(db, 'education'), orderBy('order')))
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Education)
}

export async function getExperience(): Promise<Experience[]> {
  const snapshot = await getDocs(query(collection(db, 'experience'), orderBy('order')))
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Experience)
}