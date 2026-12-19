import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Card, Container } from '@/components/ui'
import { EVENT_TYPE_LABELS, describeEvent } from '@/features/admin/activityService'
import { ACTION_LABELS, ENTITY_LABELS } from '@/features/admin/auditViewerService'
import {
  getEventCountSince,
  getRecentChanges,
  getRecentEvents,
  getUnreadMessageCount,
} from '@/features/admin/overviewService'
import { useAsync } from '@/lib/useAsync'

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function Stat({ label, value, to, linkLabel }: { label: string; value: string; to: string; linkLabel: string }) {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-fg">{value}</p>
      <Link to={to} className="mt-3 inline-block text-sm text-accent hover:text-accent-hover">
        {linkLabel}
      </Link>
    </Card>
  )
}

function Panel({
  id,
  title,
  to,
  linkLabel,
  children,
}: {
  id: string
  title: string
  to: string
  linkLabel: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <Link to={to} className="text-sm text-accent hover:text-accent-hover">
          {linkLabel}
        </Link>
      </div>
      {children}
    </section>
  )
}

export default function AdminOverview() {
  const unread = useAsync(getUnreadMessageCount)
  const weekCount = useAsync(() => getEventCountSince(7))
  const events = useAsync(() => getRecentEvents(5))
  const changes = useAsync(() => getRecentChanges(5))

  return (
    <Container className="py-8">
      <h1 className="mb-8 text-2xl font-semibold">Overview</h1>

      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        <Stat
          label="Unread messages"
          value={unread.status === 'success' ? String(unread.data) : unread.status === 'loading' ? '...' : '-'}
          to="/admin/messages"
          linkLabel="Open messages"
        />
        <Stat
          label="Visitor events, last 7 days"
          value={weekCount.status === 'success' ? String(weekCount.data) : weekCount.status === 'loading' ? '...' : '-'}
          to="/admin/activity"
          linkLabel="See all activity"
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <Panel id="recent-activity" title="Recent activity" to="/admin/activity" linkLabel="View all">
          {events.status === 'loading' && <p role="status" className="text-muted">Loading...</p>}
          {events.status === 'error' && <p className="text-muted">Could not load recent activity.</p>}
          {events.status === 'success' && events.data.length === 0 && <p className="text-muted">No activity recorded yet.</p>}
          {events.status === 'success' && events.data.length > 0 && (
            <ul className="space-y-2">
              {events.data.map((event) => {
                const detail = describeEvent(event)
                return (
                  <li key={event.id}>
                    <Card className="p-3">
                      <p className="text-sm text-fg">
                        {EVENT_TYPE_LABELS[event.type]}
                        <span className="ml-2 font-mono text-muted">{event.path}</span>
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {event.timestamp ? formatter.format(event.timestamp.toDate()) : '-'}
                        {detail && ` · ${detail}`}
                      </p>
                    </Card>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel id="recent-changes" title="Recent changes" to="/admin/audit" linkLabel="View all">
          {changes.status === 'loading' && <p role="status" className="text-muted">Loading...</p>}
          {changes.status === 'error' && <p className="text-muted">Could not load recent changes.</p>}
          {changes.status === 'success' && changes.data.length === 0 && <p className="text-muted">No changes recorded yet.</p>}
          {changes.status === 'success' && changes.data.length > 0 && (
            <ul className="space-y-2">
              {changes.data.map((log) => (
                <li key={log.id}>
                  <Card className="p-3">
                    <p className="break-words text-sm text-fg">{log.summary}</p>
                    <p className="mt-1 text-xs text-muted">
                      {log.timestamp ? formatter.format(log.timestamp.toDate()) : '-'} · {ACTION_LABELS[log.action]}{' '}
                      {ENTITY_LABELS[log.entityType].toLowerCase()}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </Container>
  )
}