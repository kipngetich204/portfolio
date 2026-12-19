import { useState, type FormEvent, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Button, Card, Container } from '@/components/ui'
import { useAuth } from '@/features/admin/AuthContext'
import {
  ITEM_KINDS,
  deleteItem,
  getProfileForEdit,
  listItems,
  normalizeProfile,
  saveItem,
  saveProfile,
  validateProfile,
  type ItemErrors,
  type ItemKind,
  type ProfileErrors,
  type StoredItem,
} from '@/features/admin/profileAdminService'
import { useAsync } from '@/lib/useAsync'
import type { Profile } from '@/types'

const fieldClass =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-fg aria-[invalid=true]:border-danger'

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-fg">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------
   Profile form
   ------------------------------------------------------------------ */

function ProfileForm({ profile }: { profile: Profile | null }) {
  const auth = useAuth()
  const [values, setValues] = useState({
    name: profile?.name ?? '',
    headline: profile?.headline ?? '',
    about: profile?.about ?? '',
    focusText: (profile?.focusAreas ?? []).join('\n'),
    location: profile?.location ?? '',
    githubUrl: profile?.githubUrl ?? '',
    linkedinUrl: profile?.linkedinUrl ?? '',
    email: profile?.email ?? '',
  })
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  if (auth.status !== 'owner') return null
  const uid = auth.user.uid

  function set(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }))
    setMessage(null)
  }

  function bind(key: keyof ProfileErrors, id: string) {
    return {
      id,
      'aria-invalid': Boolean(errors[key]),
      'aria-describedby': errors[key] ? `${id}-error` : undefined,
      className: fieldClass,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const input = normalizeProfile({
      name: values.name,
      headline: values.headline,
      about: values.about,
      focusAreas: values.focusText.split('\n'),
      location: values.location,
      githubUrl: values.githubUrl,
      linkedinUrl: values.linkedinUrl,
      email: values.email,
    })
    const found = validateProfile(input)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setMessage({ kind: 'error', text: 'Please fix the highlighted fields.' })
      return
    }
    setBusy(true)
    try {
      const changed = await saveProfile(uid, input)
      setMessage({ kind: 'ok', text: changed ? 'Profile saved.' : 'No changes to save.' })
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : 'The profile could not be saved.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-5">
      <Field id="pr-name" label="Name" error={errors.name}>
        <input type="text" value={values.name} onChange={(e) => set('name', e.target.value)} {...bind('name', 'pr-name')} />
      </Field>
      <Field id="pr-headline" label="Headline" hint="One line shown under your name on the home page." error={errors.headline}>
        <input type="text" value={values.headline} onChange={(e) => set('headline', e.target.value)} {...bind('headline', 'pr-headline')} />
      </Field>
      <Field id="pr-about" label="About" hint="Shown on the About page. Blank lines make paragraphs." error={errors.about}>
        <textarea rows={6} value={values.about} onChange={(e) => set('about', e.target.value)} {...bind('about', 'pr-about')} />
      </Field>
      <Field id="pr-focus" label="Engineering focus" hint="One per line, up to 6. Shown as cards on the home page." error={errors.focusAreas}>
        <textarea rows={4} value={values.focusText} onChange={(e) => set('focusText', e.target.value)} {...bind('focusAreas', 'pr-focus')} />
      </Field>
      <Field id="pr-location" label="Location (optional)" error={errors.location}>
        <input type="text" value={values.location} onChange={(e) => set('location', e.target.value)} {...bind('location', 'pr-location')} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="pr-github" label="GitHub link (optional)" error={errors.githubUrl}>
          <input type="url" value={values.githubUrl} onChange={(e) => set('githubUrl', e.target.value)} {...bind('githubUrl', 'pr-github')} />
        </Field>
        <Field id="pr-linkedin" label="LinkedIn link (optional)" error={errors.linkedinUrl}>
          <input type="url" value={values.linkedinUrl} onChange={(e) => set('linkedinUrl', e.target.value)} {...bind('linkedinUrl', 'pr-linkedin')} />
        </Field>
      </div>
      <Field id="pr-email" label="Public email (optional)" hint="Shown as a link in the footer when set." error={errors.email}>
        <input type="email" value={values.email} onChange={(e) => set('email', e.target.value)} {...bind('email', 'pr-email')} />
      </Field>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Save profile'}
        </Button>
        {message && (
          <p role={message.kind === 'error' ? 'alert' : 'status'} className={`text-sm ${message.kind === 'error' ? 'text-danger' : 'text-muted'}`}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------
   Generic list editor for skills, education and experience
   ------------------------------------------------------------------ */

function ItemForm({
  kind,
  item,
  defaultOrder,
  onSaved,
  onCancel,
}: {
  kind: ItemKind
  item: StoredItem | null
  defaultOrder: number
  onSaved: () => void
  onCancel: () => void
}) {
  const auth = useAuth()
  const cfg = ITEM_KINDS[kind]
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(cfg.fields.map((f) => [f.key, String(item?.[f.key] ?? '')])),
  )
  const [orderText, setOrderText] = useState(String(item?.order ?? defaultOrder))
  const [errors, setErrors] = useState<ItemErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (auth.status !== 'owner') return null
  const uid = auth.user.uid

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const order = orderText.trim() === '' ? Number.NaN : Number(orderText)

    // Validate here for field-level messages; the service validates again.
    const found: ItemErrors = {}
    for (const field of cfg.fields) {
      const value = (values[field.key] ?? '').trim()
      if (!value && field.required) found[field.key] = `Please enter ${field.label.toLowerCase()}.`
      else if (value.length > field.max) found[field.key] = `Keep this under ${field.max} characters.`
    }
    if (!Number.isInteger(order)) found.order = 'Order must be a whole number.'
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    setFormError(null)
    try {
      await saveItem(uid, kind, item?.id ?? null, values, order)
      onSaved()
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {cfg.fields.map((field) => {
        const id = `${kind}-${field.key}`
        const common = {
          id,
          value: values[field.key] ?? '',
          'aria-invalid': Boolean(errors[field.key]),
          'aria-describedby': errors[field.key] ? `${id}-error` : undefined,
          className: fieldClass,
          onChange: (e: { target: { value: string } }) => setValues((c) => ({ ...c, [field.key]: e.target.value })),
        }
        return (
          <Field key={field.key} id={id} label={field.label} hint={field.hint} error={errors[field.key]}>
            {field.multiline ? <textarea rows={3} {...common} /> : <input type="text" {...common} />}
          </Field>
        )
      })}
      <Field id={`${kind}-order`} label="Display order" hint="Lower numbers appear first." error={errors.order}>
        <input
          id={`${kind}-order`}
          type="number"
          step={1}
          value={orderText}
          onChange={(e) => setOrderText(e.target.value)}
          aria-invalid={Boolean(errors.order)}
          aria-describedby={errors.order ? `${kind}-order-error` : undefined}
          className={`${fieldClass} sm:max-w-32`}
        />
      </Field>

      {formError && (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : item ? 'Save changes' : `Add ${cfg.singular}`}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function ItemSection({ kind }: { kind: ItemKind }) {
  const auth = useAuth()
  const cfg = ITEM_KINDS[kind]
  const [version, setVersion] = useState(0)
  const state = useAsync(() => listItems(kind), [kind, version])

  const [editing, setEditing] = useState<string | null>(null) // an item id, or 'new'
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (auth.status !== 'owner') return null
  const uid = auth.user.uid

  const items = state.status === 'success' ? state.data : []
  const nextOrder = items.reduce((max, i) => Math.max(max, Number(i.order) || 0), 0) + 1

  function saved() {
    setEditing(null)
    setVersion((v) => v + 1)
  }

  async function remove(id: string) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await deleteItem(uid, kind, id)
      setConfirmId(null)
      setVersion((v) => v + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby={`${kind}-heading`} className="mt-12">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={`${kind}-heading`} className="text-xl font-semibold">
          {cfg.title}
        </h2>
        {editing === null && (
          <Button variant="secondary" onClick={() => setEditing('new')}>
            <Plus size={16} aria-hidden="true" />
            Add
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {error}
        </p>
      )}
      {state.status === 'loading' && <p role="status" className="text-muted">Loading...</p>}
      {state.status === 'error' && <p className="text-muted">Could not load this list. Please refresh.</p>}

      {editing === 'new' && (
        <Card className="mb-4 max-w-2xl">
          <ItemForm kind={kind} item={null} defaultOrder={nextOrder} onSaved={saved} onCancel={() => setEditing(null)} />
        </Card>
      )}

      {state.status === 'success' && items.length === 0 && editing !== 'new' && (
        <p className="text-muted">Nothing here yet.</p>
      )}

      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <Card>
              {editing === item.id ? (
                <ItemForm kind={kind} item={item} defaultOrder={nextOrder} onSaved={saved} onCancel={() => setEditing(null)} />
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg">{cfg.label(item)}</p>
                    <p className="text-sm text-muted">
                      {cfg.subtitle(item)} &middot; order {item.order}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" disabled={busy} onClick={() => setEditing(item.id)}>
                      Edit
                    </Button>
                    {confirmId === item.id ? (
                      <>
                        <Button
                          variant="secondary"
                          disabled={busy}
                          className="border-danger text-danger hover:border-danger hover:text-danger"
                          onClick={() => remove(item.id)}
                        >
                          {busy ? 'Deleting...' : 'Confirm delete'}
                        </Button>
                        <Button variant="ghost" disabled={busy} onClick={() => setConfirmId(null)}>
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button variant="ghost" disabled={busy} onClick={() => setConfirmId(item.id)}>
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------
   Page
   ------------------------------------------------------------------ */

export default function AdminProfile() {
  const state = useAsync(getProfileForEdit)

  return (
    <Container className="py-8">
      <h1 className="mb-8 text-2xl font-semibold">Profile</h1>

      {state.status === 'loading' && <p role="status" className="text-muted">Loading...</p>}
      {state.status === 'error' && <p className="text-muted">The profile could not be loaded. Please refresh.</p>}
      {state.status === 'success' && <ProfileForm profile={state.data} />}

      {state.status === 'success' && (
        <>
          <ItemSection kind="skill" />
          <ItemSection kind="education" />
          <ItemSection kind="experience" />
        </>
      )}
    </Container>
  )
}