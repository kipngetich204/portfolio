import { useEffect, useState } from 'react'
import type { QueryDocumentSnapshot } from 'firebase/firestore'
import { Button, Card, Container, Tag } from '@/components/ui'
import {
  ACTION_LABELS,
  ENTITY_LABELS,
  formatValue,
  loadAuditPage,
  type AuditFilters,
} from '@/features/admin/auditViewerService'
import type { AuditEntityType, AuditLog } from '@/types'

const fieldClass = 'rounded-md border border-line bg-surface px-3 py-2 text-sm text-fg'

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' })

function loadErrorMessage(error: unknown): string {
  if ((error as { code?: string }).code === 'failed-precondition') {
    return 'This filter needs a database index that is not ready yet. Deploy it with "npx firebase deploy --only firestore:indexes" and wait until it shows as Enabled in the console.'
  }
  return 'The history could not be loaded. Please refresh and try again.'
}

function Headline({ log }: { log: AuditLog }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
      <span className="whitespace-nowrap text-sm text-muted">
        {log.timestamp ? formatter.format(log.timestamp.toDate()) : '-'}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <Tag>{ACTION_LABELS[log.action]}</Tag>
        <Tag>{ENTITY_LABELS[log.entityType]}</Tag>
      </div>
      <span className="min-w-0 break-words text-fg">{log.summary}</span>
    </div>
  )
}

function Changes({ changes }: { changes: NonNullable<AuditLog['changes']> }) {
  return (
    <dl className="mt-4 space-y-4">
      {Object.entries(changes).map(([field, change]) => (
        <div key={field}>
          <dt className="mb-2 font-mono text-sm text-fg">{field}</dt>
          <dd className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs text-muted">Before</p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md border border-line bg-page p-3 text-sm text-muted">
                {formatValue(change.before)}
              </pre>
            </div>
            <div>
              <p className="mb-1 text-xs text-muted">After</p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md border border-line bg-page p-3 text-sm text-fg">
                {formatValue(change.after)}
              </pre>
            </div>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default function AdminAudit() {
  const [filters, setFilters] = useState<AuditFilters>({ entityType: '', from: '', to: '' })
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [cursor, setCursor] = useState<QueryDocumentSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const rangeInvalid = Boolean(filters.from && filters.to && filters.from > filters.to)

  useEffect(() => {
    if (rangeInvalid) return
    let cancelled = false
    setLoading(true)
    setError(null)

    loadAuditPage(filters, null)
      .then((page) => {
        if (cancelled) return
        setLogs(page.logs)
        setCursor(page.cursor)
        setLoading(false)
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setLogs([])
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
      const page = await loadAuditPage(filters, cursor)
      setLogs((current) => [...current, ...page.logs])
      setCursor(page.cursor)
    } catch (e) {
      setError(loadErrorMessage(e))
    } finally {
      setLoadingMore(false)
    }
  }

  const filtersActive = Boolean(filters.entityType || filters.from || filters.to)

  return (
    <Container className="py-8">
      <h1 className="mb-2 text-2xl font-semibold">Change history</h1>
      <p className="mb-6 text-sm text-muted">
        Every change made through the admin area, newest first. Records cannot be edited or deleted. Times are shown in
        your local time zone.
      </p>

      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="aud-type" className="mb-1 block text-xs text-muted">
            What changed
          </label>
          <select
            id="aud-type"
            value={filters.entityType}
            onChange={(e) => setFilters((f) => ({ ...f, entityType: e.target.value as AuditEntityType | '' }))}
            className={fieldClass}
          >
            <option value="">Everything</option>
            {(Object.keys(ENTITY_LABELS) as AuditEntityType[]).map((type) => (
              <option key={type} value={type}>
                {ENTITY_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="aud-from" className="mb-1 block text-xs text-muted">
            From
          </label>
          <input
            id="aud-from"
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="aud-to" className="mb-1 block text-xs text-muted">
            To
          </label>
          <input
            id="aud-to"
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            className={fieldClass}
          />
        </div>
        {filtersActive && (
          <Button variant="ghost" onClick={() => setFilters({ entityType: '', from: '', to: '' })}>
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

      {!loading && !error && !rangeInvalid && logs.length === 0 && (
        <p className="text-muted">{filtersActive ? 'No changes match these filters.' : 'No changes recorded yet.'}</p>
      )}

      {!loading && logs.length > 0 && (
        <>
          <ul className="space-y-3">
            {logs.map((log) => {
              const hasChanges = Boolean(log.changes && Object.keys(log.changes).length > 0)
              return (
                <li key={log.id}>
                  <Card className="p-4">
                    {hasChanges ? (
                      <details>
                        <summary className="cursor-pointer list-none">
                          <Headline log={log} />
                          <span className="mt-2 block text-xs text-muted">Show what changed</span>
                        </summary>
                        <Changes changes={log.changes!} />
                        <p className="mt-4 break-all font-mono text-xs text-muted">
                          {log.entityType}/{log.entityId} &middot; by {log.actorUid}
                        </p>
                      </details>
                    ) : (
                      <>
                        <Headline log={log} />
                        <p className="mt-2 break-all font-mono text-xs text-muted">
                          {log.entityType}/{log.entityId} &middot; by {log.actorUid}
                        </p>
                      </>
                    )}
                  </Card>
                </li>
              )
            })}
          </ul>

          <div className="mt-4 flex items-center gap-4">
            <p className="text-sm text-muted" aria-live="polite">
              Showing {logs.length} {logs.length === 1 ? 'record' : 'records'}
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