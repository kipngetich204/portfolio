import { addDoc, collection, serverTimestamp, Timestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { ExternalLinkTarget } from '@/types'

/**
 * Visitor event recording. Each event has exactly the fields firestore.rules
 * accepts: a type, a random session ID, the page path, a server timestamp and
 * an expiry date, plus the few extra fields listed per type below.
 *
 * Never recorded: IP address, user agent, name, email, message content,
 * query strings or URL fragments. Recording is fire-and-forget: a failure
 * here must never affect the page the visitor is using.
 */

// The rules accept an expiry at most 91 days ahead. 89 leaves room for a visitor
// whose device clock runs up to about two days fast.
const RETENTION_DAYS = 89
const DAY_MS = 86_400_000

const SESSION_KEY = 'portfolio-session'
const OPT_OUT_KEY = 'portfolio-no-track'

let memorySessionId: string | null = null
let lastPageViewPath: string | null = null
let lastProjectViewId: string | null = null
let firstPageViewDone = false

/** Tracking is skipped in development (unless enabled), for opted-out browsers and for Do Not Track. */
function isEnabled(): boolean {
  if (import.meta.env.DEV && import.meta.env.VITE_TRACK_IN_DEV !== 'true') return false
  try {
    if (localStorage.getItem(OPT_OUT_KEY) === '1') return false
  } catch {
    // storage unavailable: carry on
  }
  if (typeof navigator !== 'undefined' && navigator.doNotTrack === '1') return false
  return true
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

/** A random ID kept in sessionStorage: new per tab, gone when the tab closes. No cookies. */
function getSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY)
    if (existing && existing.length >= 8 && existing.length <= 64) return existing
    const id = createId()
    sessionStorage.setItem(SESSION_KEY, id)
    return id
  } catch {
    memorySessionId ??= createId()
    return memorySessionId
  }
}

/** The website the visitor came from, only when it is a different site. Host only, never the full address. */
function externalReferrerHost(): string | null {
  try {
    if (!document.referrer) return null
    const host = new URL(document.referrer).host
    return host && host !== window.location.host ? host.slice(0, 100) : null
  } catch {
    return null
  }
}

function record(path: string, fields: Record<string, unknown>): void {
  // The admin area is never tracked.
  if (path.startsWith('/admin') || !isEnabled()) return

  void addDoc(collection(db, 'events'), {
    ...fields,
    sessionId: getSessionId(),
    path: path.slice(0, 200) || '/',
    timestamp: serverTimestamp(),
    expireAt: Timestamp.fromMillis(Date.now() + RETENTION_DAYS * DAY_MS),
  }).catch(() => {
    // Deliberately ignored: tracking must never break the site.
  })
}

function currentPath(): string {
  return window.location.pathname
}

/** A page was viewed. Repeats of the same path in a row are ignored (e.g. development double-runs). */
export function trackPageView(path: string): void {
  if (path === lastPageViewPath) return
  lastPageViewPath = path

  if (!path.startsWith('/projects')) lastProjectViewId= null;

  const fields: Record<string, unknown> = { type: 'page_view' }
  if (!firstPageViewDone) {
    firstPageViewDone = true
    const host = externalReferrerHost()
    if (host) fields.referrerHost = host
  }
  record(path, fields)
}

/** A project's detail page was opened. */
export function trackProjectView(projectId: string): void {
  if (projectId === lastProjectViewId) return
  lastProjectViewId = projectId
  record(currentPath(), { type: 'project_view', projectId: projectId.slice(0, 100) })
}

export function trackCvDownload(): void {
  record(currentPath(), { type: 'cv_download' })
}

export function trackExternalLink(target: ExternalLinkTarget, projectId?: string): void {
  const fields: Record<string, unknown> = { type: 'external_link_click', target }
  if (projectId) fields.projectId = projectId.slice(0, 100)
  record(currentPath(), fields)
}

/** A contact form was submitted. Only whether it worked is recorded, never what was written. */
export function trackContactSubmit(success: boolean): void {
  record(currentPath(), { type: 'contact_submit', success })
}