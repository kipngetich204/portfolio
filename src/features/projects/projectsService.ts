import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Project } from '@/types'

/**
 * Read-only access to published projects, for the public site.
 * (Admin create/update/delete lives in a separate service later.)
 */

const projectsRef = collection(db, 'projects')

function toProject(id: string, data: Record<string, unknown>): Project {
  return { id, ...data } as Project
}

// Sorting happens here because combining where() on one field with
// orderBy() on another would need a composite index. For a portfolio-sized
// collection, sorting in memory is simpler and free.
function byOrder(a: Project, b: Project): number {
  return a.order - b.order
}

/** All published projects, in display order. */
export async function getPublishedProjects(): Promise<Project[]> {
  // The security rules only allow visitors to list projects when the query
  // is filtered to published ones, so this filter is required, not optional.
  const snapshot = await getDocs(query(projectsRef, where('published', '==', true)))
  return snapshot.docs.map((d) => toProject(d.id, d.data())).sort(byOrder)
}

/** Published projects flagged as featured, for the home page. */
export async function getFeaturedProjects(): Promise<Project[]> {
  const snapshot = await getDocs(
    query(projectsRef, where('published', '==', true), where('featured', '==', true)),
  )
  return snapshot.docs.map((d) => toProject(d.id, d.data())).sort(byOrder)
}

/**
 * One project by slug (the slug is the document ID).
 * Returns null when it does not exist OR is an unpublished draft: for a
 * visitor, the rules deny both cases the same way, so they look identical.
 */
export async function getProjectBySlug(slug: string): Promise<Project | null> {
  try {
    const snapshot = await getDoc(doc(db, 'projects', slug))
    return snapshot.exists() ? toProject(snapshot.id, snapshot.data()) : null
  } catch (error) {
    if ((error as { code?: string }).code === 'permission-denied') return null
    throw error
  }
}