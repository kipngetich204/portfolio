import {
  browserSessionPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { app } from '@/lib/firebase'

const auth = getAuth(app)

function ownerUid(): string {
  const uid = import.meta.env.VITE_OWNER_UID as string | undefined
  if (!uid) throw new Error('Missing environment variable VITE_OWNER_UID.')
  return uid
}

/** UI-level check only. The Firestore rules are what actually enforce ownership. */
export function isOwner(user: User | null): boolean {
  return Boolean(user) && user!.uid === ownerUid()
}

/** Turns Firebase error codes into messages that never reveal which part was wrong. */
function friendlyMessage(code: string | undefined): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-email':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'The email or password is incorrect.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.'
    case 'auth/network-request-failed':
      return 'Network problem. Please check your connection and try again.'
    default:
      return 'Sign-in failed. Please try again.'
  }
}

/**
 * Signs in with email and password. The session lasts until the tab is closed,
 * which is safer on a shared computer than staying signed in indefinitely.
 * Throws an Error whose message is safe to show to the user.
 */
export async function signInOwner(email: string, password: string): Promise<void> {
  try {
    await setPersistence(auth, browserSessionPersistence)
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
    if (!isOwner(credential.user)) {
      await signOut(auth)
      // Same wording as a wrong password, so an outsider learns nothing.
      throw new Error('The email or password is incorrect.')
    }
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code) throw new Error(friendlyMessage(code))
    throw error
  }
}

export function signOutOwner(): Promise<void> {
  return signOut(auth)
}

/** Calls back whenever the signed-in user changes. Returns an unsubscribe function. */
export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback)
}