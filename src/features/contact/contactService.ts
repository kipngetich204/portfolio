import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { NewContactMessage } from '@/types'

// These limits mirror firestore.rules. If you change one, change the other.
export const LIMITS = {
  name: 100,
  email: 200,
  message: 2000,
} as const

export type ContactErrors = Partial<Record<keyof NewContactMessage, string>>

// Deliberately simple. It is compatible with (and slightly stricter than) the rule's check.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Trims the input and returns any problems, keyed by field. An empty object means valid. */
export function validateContact(input: NewContactMessage): { values: NewContactMessage; errors: ContactErrors } {
  const values: NewContactMessage = {
    name: input.name.trim(),
    email: input.email.trim(),  
    message: input.message.trim(),
  }
  const errors: ContactErrors = {}

  if (!values.name) errors.name = 'Please enter your name.'
  else if (values.name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`

  if (!values.email) errors.email = 'Please enter your email address.'
  else if (!EMAIL_PATTERN.test(values.email) || values.email.length > LIMITS.email)
    errors.email = 'Please enter a valid email address.'

  if (!values.message) errors.message  = 'Please write a message.'
  else if (values.message.length > LIMITS.message)
    errors.message = `Please keep your message under ${LIMITS.message} characters.`

  return { values, errors }
}

/**
 * Stores a contact message. Visitors can create but never read messages
 * (see firestore.rules), so this deliberately returns nothing.
 * Throws if the write is refused or the network fails.
 */
export async function sendContactMessage(values: NewContactMessage): Promise<void> {
  await addDoc(collection(db, 'messages'), {
    name: values.name,
    email: values.email,
    message: values.message,
    createdAt: serverTimestamp(),
    read: false,
  })
}