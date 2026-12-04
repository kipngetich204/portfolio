import type { Timestamp } from 'firebase/firestore'

/* ------------------------------------------------------------------
   Public content
   ------------------------------------------------------------------ */

export type ProjectStatus = 'completed' | 'ongoing'

export interface Project {
  id: string
  slug: string
  title: string
  summary: string
  category: string
  techTags: string[]
  status: ProjectStatus
  objective: string
  architecture: string
  decisions: string
  challenges: string
  outcome: string
  repoUrl?: string
  demoUrl?: string
  featured: boolean
  published: boolean
  order: number
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Profile {
  name: string
  headline: string
  about: string
  focusAreas: string[]
  location?: string
  githubUrl?: string
  linkedinUrl?: string
  email?: string
  updatedAt: Timestamp
}

export interface Skill {
  id: string
  name: string
  group: string
  order: number
}

export interface Education {
  id: string
  institution: string
  qualification: string
  period: string
  description?: string
  order: number
}

export interface Experience {
  id: string
  organization: string
  role: string
  period: string
  description?: string
  order: number
}

export interface CvConfig {
  fileName: string
  downloadUrl: string
  updatedAt: Timestamp
}

 //  Visitor events (collection: events)
 //  Common fields on every event, plus fields specific to each type.
 //  No IP address, no user agent, no message content is ever stored.


export type ExternalLinkTarget = 'github' | 'linkedin' | 'email' | 'repo' | 'demo'

interface BaseEvent {
  sessionId: string
  path: string
  timestamp: Timestamp
  expireAt: Timestamp // used by the Firestore TTL policy (90-day retention)
}

export type VisitorEvent =
  | (BaseEvent & { type: 'page_view'; referrerHost?: string })
  | (BaseEvent & { type: 'project_view'; projectId: string })
  | (BaseEvent & { type: 'cv_download' })
  | (BaseEvent & { type: 'external_link_click'; target: ExternalLinkTarget; projectId?: string })
  | (BaseEvent & { type: 'contact_submit'; success: boolean })

export type VisitorEventType = VisitorEvent['type']

/* ------------------------------------------------------------------
   Audit history (collection: auditLogs), append-only
   ------------------------------------------------------------------ */

export type AuditAction = 'create' | 'update' | 'delete' | 'replace'
export type AuditEntityType = 'project' | 'skill' | 'profile' | 'education' | 'experience' | 'cv' | 'config'

export interface AuditFieldChange {
  before: unknown
  after: unknown
}

export interface AuditLog {
  id: string
  timestamp: Timestamp
  actorUid: string
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  summary: string
  changes?: Record<string, AuditFieldChange>
}

/* ------------------------------------------------------------------
   Contact messages (collection: messages)
   ------------------------------------------------------------------ */

export interface ContactMessage {
  id: string
  name: string
  email: string
  message: string
  createdAt: Timestamp
  read: boolean
}

/* ------------------------------------------------------------------
   Helper types for creating documents (the server sets id/timestamps)
   ------------------------------------------------------------------ */

export type NewProject = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>
export type NewContactMessage = Pick<ContactMessage, 'name' | 'email' | 'message'>