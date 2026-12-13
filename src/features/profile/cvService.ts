import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'

/** Used until a CV has been recorded in the admin area. */
export const DEFAULT_CV_URL = '/cv/Kipngetich-Brian-CV.pdf'

/**
 * The URL of the current CV. Never throws: if the record is missing, unreadable
 * or looks wrong, the default is used so the download button always works.
 * Only paths inside /cv/ are accepted, so a bad value can never become a
 * link to somewhere else.
 */
export async function getCvUrl(): Promise<string> {
  try {
    const snapshot = await getDoc(doc(db, 'config', 'cv'))
    const url = snapshot.exists() ? snapshot.data().downloadUrl : null
    return typeof url === 'string' && url.startsWith('/cv/') ? url : DEFAULT_CV_URL
  } catch {
    return DEFAULT_CV_URL
  }
}