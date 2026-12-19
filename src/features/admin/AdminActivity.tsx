import { useEffect, useState } from 'react'
import type { QueryDocumentSnapshot } from 'firebase/firestore'
import { Button, Container } from '@/components/ui'
import {
  EVENT_TYPE_LABELS,
  describeEvent,
  loadEventPage,
  type EventFilters,
  type StoredEvent,
} from '@/features/admin/activityService'
import type { VisitorEventType } from '@/types'


const fieldClass = 'rounded-md border border-line bg-surface px-3 py-2 text-sm text-fg'

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' })

function loadErrorMessage(error: unknown): string {
  if ((error as { code?: string }).code === 'failed-precondition') {
    return 'This filter needs a database index that is not ready yet. Deploy it with "npx firebase deploy --only firestore:indexes" and wait until it shows as Enabled in the console.'
  }
  return 'The activity could not be loaded. Please refresh and try again.'
}


export default function AdminActivity() {
  const [filters, setFilters] = useState<EventFilters>({ type: '', from: '', to: '' })
  const [events, setEvents] = useState<StoredEvent[]>([])
  const [cursor, setCursor] = useState<QueryDocumentSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const rangeInvalid = Boolean(filters.from && filters.to && filters.from > filters.to)

  // Reload from the first page whenever a filter changes.
  useEffect(() => {
    if (rangeInvalid) return
    let cancelled = false
    setLoading(true)
    setError(null)

    loadEventPage(filters, null)
      .then((page) => {
        if (cancelled) return
        setEvents(page.events)
        setCursor(page.cursor)
        setLoading(false)
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setEvents([])
        setCursor(null)
        setError(loadErrorMessage(e))
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [filters, rangeInvalid])

  async function loadMore() {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await loadEventPage(filters, cursor)
      setEvents((current) => [...current, ...page.events])
      setCursor(page.cursor)
    } catch (e) {
      setError(loadErrorMessage(e))
    } finally {
      setLoadingMore(false)
    }
  }

  const filtersActive = Boolean(filters.type || filters.from || filters.to)

  return (
    <Container className="py-8">
      <h1 className="mb-2 text-2xl font-semibold">Visitor activity</h1>
      <p className="mb-6 text-sm text-muted">
        Newest first. Records are deleted automatically after 90 days. Times are shown in your local time zone.
      </p>

      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="act-type" className="mb-1 block text-xs text-muted">
            Type
          </label>
          <select
            id="act-type"
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value as VisitorEventType | '' }))}
            className={fieldClass}
          >
            <option value="">All types</option>
            {(Object.keys(EVENT_TYPE_LABELS) as VisitorEventType[]).map((type) => (
              <option key={type} value={type}>
                {EVENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="act-from" className="mb-1 block text-xs text-muted">
            From
          </label>
          <input
            id="act-from"
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="act-to" className="mb-1 block text-xs text-muted">
            To
          </label>
          <input
            id="act-to"
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            className={fieldClass}
          />
        </div>
        {filtersActive && (
          <Button variant="ghost" onClick={() => setFilters({ type: '', from: '', to: '' })}>
            Clear filters
          </Button>
        )}
      </div>

      {rangeInvalid && (
        <p role="alert" className="mb-4 text-sm text-danger">
          The start date must be on or before the end date.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 max-w-2xl text-sm text-danger">
          {error}
        </p>
      )}

      {loading && !rangeInvalid && (
        <p role="status" className="text-muted">
          Loading...
        </p>
      )}

      {!loading && !error && !rangeInvalid && events.length === 0 && (
        <p className="text-muted">{filtersActive ? 'No activity matches these filters.' : 'No activity recorded yet.'}</p>
      )}

      {!loading && events.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">Visitor activity, newest first</caption>
              <thead className="border-b border-line bg-surface text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Time</th>
                  <th scope="col" className="px-4 py-3 font-medium">Type</th>
                  <th scope="col" className="px-4 py-3 font-medium">Page</th>
                  <th scope="col" className="px-4 py-3 font-medium">Details</th>
                  <th scope="col" className="px-4 py-3 font-medium">Session</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id} className="border-b border-line last:border-b-0">
                    <td className="whitespace-nowrap px-4 py-3 text-fg">
                      {event.timestamp ? formatter.format(event.timestamp.toDate()) : '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-fg">{EVENT_TYPE_LABELS[event.type]}</td>
                    <td className="px-4 py-3 font-mono text-muted">{event.path}</td>
                    <td className="px-4 py-3 text-muted">{describeEvent(event)}</td>
                    <td className="px-4 py-3 font-mono text-muted" title={event.sessionId}>
                      {event.sessionId.slice(0, 8)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <p className="text-sm text-muted" aria-live="polite">
              Showing {events.length} {events.length === 1 ? 'record' : 'records'}
            </p>
            {cursor && (
              <Button variant="secondary" disabled={loadingMore} onClick={loadMore}>
                {loadingMore ? 'Loading...' : 'Load more'}
              </Button>
            )}
          </div>
        </>
      )}
    </Container>
  )
}