import { useEffect, useState } from 'react'
import type { QueryDocumentSnapshot } from 'firebase/firestore'
import { Button, Card, Container, Tag } from '@/components/ui'
import {
  deleteMessage,
  loadMessagePage,
  safeMailto,
  setMessageRead,
} from '@/features/admin/messagesService'
import type { ContactMessage } from '@/types'

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export default function AdminMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [cursor, setCursor] = useState<QueryDocumentSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [unreadOnly, setUnreadOnly] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadMessagePage(null)
      .then((page) => {
        if (cancelled) return
        setMessages(page.messages)
        setCursor(page.cursor)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setError('The messages could not be loaded. Please refresh and try again.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function loadMore() {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await loadMessagePage(cursor)
      setMessages((current) => [...current, ...page.messages])
      setCursor(page.cursor)
    } catch {
      setError('More messages could not be loaded. Please try again.')
    } finally {
      setLoadingMore(false)
    }
  }

  /** Changes one message's read state. The list updates only after the save succeeds. */
  async function changeRead(id: string, read: boolean) {
    if (busyId) return
    setBusyId(id)
    setError(null)
    try {
      await setMessageRead(id, read)
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, read } : m)))
    } catch {
      setError('The change could not be saved. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(id: string) {
    if (busyId) return
    setBusyId(id)
    setError(null)
    try {
      await deleteMessage(id)
      setMessages((current) => current.filter((m) => m.id !== id))
      setConfirmId(null)
    } catch {
      setError('The message could not be deleted. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  const unreadCount = messages.filter((m) => !m.read).length
  const visible = unreadOnly ? messages.filter((m) => !m.read) : messages

  return (
    <Container className="py-8">
      <h1 className="mb-2 text-2xl font-semibold">Messages</h1>
      <p className="mb-6 text-sm text-muted">
        Sent through the contact form, newest first. Only you can read them. Delete a message when someone asks, or
        when you no longer need it.
      </p>

      {!loading && messages.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-3 text-sm text-fg">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
            Unread only
          </label>
          <p className="text-sm text-muted" aria-live="polite">
            {unreadCount} unread of {messages.length} loaded
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {error}
        </p>
      )}

      {loading && (
        <p role="status" className="text-muted">
          Loading...
        </p>
      )}

      {!loading && !error && messages.length === 0 && <p className="text-muted">No messages yet.</p>}

      {!loading && messages.length > 0 && visible.length === 0 && (
        <p className="text-muted">No unread messages among those loaded.</p>
      )}

      <ul className="space-y-3">
        {visible.map((m) => {
          const busy = busyId === m.id
          const mailto = safeMailto(m.email)
          return (
            <li key={m.id}>
              <Card className="p-4">
                <details
                  onToggle={(e) => {
                    // Opening an unread message marks it as read.
                    if ((e.currentTarget as HTMLDetailsElement).open && !m.read) void changeRead(m.id, true)
                  }}
                >
                  <summary className="cursor-pointer list-none">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                      <span className="whitespace-nowrap text-sm text-muted">
                        {m.createdAt ? formatter.format(m.createdAt.toDate()) : '-'}
                      </span>
                      {!m.read && <Tag>Unread</Tag>}
                      <span className={`min-w-0 truncate ${m.read ? 'text-muted' : 'font-medium text-fg'}`}>
                        {m.name}
                      </span>
                    </div>
                    <span className="mt-1 block text-xs text-muted">Show message</span>
                  </summary>

                  <div className="mt-4 border-t border-line pt-4">
                    <p className="text-sm text-muted">
                      From {m.name} &middot;{' '}
                      {mailto ? (
                        <a href={mailto} className="text-accent hover:text-accent-hover">
                          {m.email}
                        </a>
                      ) : (
                        <span className="break-all">{m.email}</span>
                      )}
                    </p>
                    <p className="mt-3 whitespace-pre-wrap break-words text-fg">{m.message}</p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button variant="secondary" disabled={busy} onClick={() => changeRead(m.id, !m.read)}>
                        {m.read ? 'Mark as unread' : 'Mark as read'}
                      </Button>
                      {confirmId === m.id ? (
                        <>
                          <Button
                            variant="secondary"
                            disabled={busy}
                            className="border-danger text-danger hover:border-danger hover:text-danger"
                            onClick={() => remove(m.id)}
                          >
                            {busy ? 'Deleting...' : 'Confirm delete'}
                          </Button>
                          <Button variant="ghost" disabled={busy} onClick={() => setConfirmId(null)}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button variant="ghost" disabled={busy} onClick={() => setConfirmId(m.id)}>
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </details>
              </Card>
            </li>
          )
        })}
      </ul>

      {cursor && (
        <div className="mt-4">
          <Button variant="secondary" disabled={loadingMore} onClick={loadMore}>
            {loadingMore ? 'Loading...' : 'Load more'}
          </Button>
        </div>
      )}
    </Container>
  )
}