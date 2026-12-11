import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button, Container } from '@/components/ui'
import { useAuth } from '@/features/admin/AuthContext'
import {
  createProject,
  getProjectForEdit,
  normalizeInput,
  projectToInput,
  updateProject,
  validateProject,
  type ProjectErrors,
  type ProjectInput,
} from '@/features/admin/projectsAdminService'
import { useAsync } from '@/lib/useAsync'
import type { Project } from '@/types'

/* ------------------------------------------------------------------
   Form values (everything is a string or boolean while editing)
   ------------------------------------------------------------------ */

interface FormValues {
  slug: string
  title: string
  summary: string
  category: string
  techTagsText: string
  status: Project['status']
  objective: string
  architecture: string
  decisions: string
  challenges: string
  outcome: string
  repoUrl: string
  demoUrl: string
  orderText: string
  featured: boolean
  published: boolean
}

const EMPTY: FormValues = {
  slug: '',
  title: '',
  summary: '',
  category: '',
  techTagsText: '',
  status: 'ongoing',
  objective: '',
  architecture: '',
  decisions: '',
  challenges: '',
  outcome: '',
  repoUrl: '',
  demoUrl: '',
  orderText: '1',
  featured: false,
  published: false,
}

function fromProject(project: Project): FormValues {
  const input = projectToInput(project)
  return {
    slug: project.slug,
    title: input.title,
    summary: input.summary,
    category: input.category,
    techTagsText: input.techTags.join(', '),
    status: input.status,
    objective: input.objective,
    architecture: input.architecture,
    decisions: input.decisions,
    challenges: input.challenges,
    outcome: input.outcome,
    repoUrl: input.repoUrl ?? '',
    demoUrl: input.demoUrl ?? '',
    orderText: String(input.order),
    featured: input.featured,
    published: input.published,
  }
}

function toInput(v: FormValues): ProjectInput {
  return {
    title: v.title,
    summary: v.summary,
    category: v.category,
    techTags: v.techTagsText.split(','),
    status: v.status,
    objective: v.objective,
    architecture: v.architecture,
    decisions: v.decisions,
    challenges: v.challenges,
    outcome: v.outcome,
    repoUrl: v.repoUrl,
    demoUrl: v.demoUrl,
    order: v.orderText.trim() === '' ? Number.NaN : Number(v.orderText),
    featured: v.featured,
    published: v.published,
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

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
   The form
   ------------------------------------------------------------------ */

function ProjectFormFields({ initial, editingId }: { initial: FormValues; editingId: string | null }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const isNew = editingId === null

  const [values, setValues] = useState<FormValues>(initial)
  const [slugTouched, setSlugTouched] = useState(false)
  const [errors, setErrors] = useState<ProjectErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (auth.status !== 'owner') return null
  const uid = auth.user.uid

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setNotice(null)
  }

  /** Common attributes that tie an input to its error message. */
  function bind(key: keyof ProjectErrors, id: string) {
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
    setFormError(null)
    setNotice(null)

    const slug = values.slug.trim()
    const input = normalizeInput(toInput(values))
    const found = validateProject(isNew ? slug : null, input)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.')
      return
    }

    setBusy(true)
    try {
      if (isNew) {
        await createProject(uid, slug, input)
      } else {
        const changed = await updateProject(uid, editingId, input)
        if (!changed) {
          setNotice('No changes to save.')
          setBusy(false)
          return
        }
      }
      navigate('/admin/projects')
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'The project could not be saved.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-6">
      {formError && (
        <p role="alert" className="rounded-md border border-danger px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}

      <Field id="pf-title" label="Title" error={errors.title}>
        <input
          type="text"
          value={values.title}
          onChange={(e) => {
            set('title', e.target.value)
            if (isNew && !slugTouched) set('slug', slugify(e.target.value))
          }}
          {...bind('title', 'pf-title')}
        />
      </Field>

      <Field
        id="pf-slug"
        label="Slug"
        hint={isNew ? 'Used in the web address and cannot be changed later.' : 'The slug cannot be changed.'}
        error={errors.slug}
      >
        <input
          type="text"
          value={values.slug}
          readOnly={!isNew}
          onChange={(e) => {
            setSlugTouched(true)
            set('slug', e.target.value)
          }}
          {...bind('slug', 'pf-slug')}
          className={`${fieldClass} ${isNew ? '' : 'text-muted'}`}
        />
      </Field>

      <Field id="pf-summary" label="Summary" hint="One or two sentences shown on the project card." error={errors.summary}>
        <textarea rows={2} value={values.summary} onChange={(e) => set('summary', e.target.value)} {...bind('summary', 'pf-summary')} />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="pf-category" label="Category" hint="For example: Web App, Data, Automation." error={errors.category}>
          <input type="text" value={values.category} onChange={(e) => set('category', e.target.value)} {...bind('category', 'pf-category')} />
        </Field>

        <Field id="pf-status" label="Status">
          <select
            id="pf-status"
            value={values.status}
            onChange={(e) => set('status', e.target.value as Project['status'])}
            className={fieldClass}
          >
            <option value="completed">Completed</option>
            <option value="ongoing">Ongoing</option>
          </select>
        </Field>
      </div>

      <Field id="pf-tags" label="Technologies" hint="Separate with commas, for example: React, TypeScript, Firebase." error={errors.techTags}>
        <input type="text" value={values.techTagsText} onChange={(e) => set('techTagsText', e.target.value)} {...bind('techTags', 'pf-tags')} />
      </Field>

      <fieldset className="space-y-6 border-t border-line pt-6">
        <legend className="-mt-3 bg-page pr-2 text-sm font-medium text-fg">Case study</legend>
        <Field id="pf-objective" label="Objective" hint="What problem were you solving, and for whom?" error={errors.objective}>
          <textarea rows={4} value={values.objective} onChange={(e) => set('objective', e.target.value)} {...bind('objective', 'pf-objective')} />
        </Field>
        <Field id="pf-architecture" label="Architecture" hint="How is it built? Main parts and how they connect." error={errors.architecture}>
          <textarea rows={4} value={values.architecture} onChange={(e) => set('architecture', e.target.value)} {...bind('architecture', 'pf-architecture')} />
        </Field>
        <Field id="pf-decisions" label="Engineering decisions" hint="Key choices and why you made them." error={errors.decisions}>
          <textarea rows={4} value={values.decisions} onChange={(e) => set('decisions', e.target.value)} {...bind('decisions', 'pf-decisions')} />
        </Field>
        <Field id="pf-challenges" label="Challenges" hint="What was hard, and how did you handle it?" error={errors.challenges}>
          <textarea rows={4} value={values.challenges} onChange={(e) => set('challenges', e.target.value)} {...bind('challenges', 'pf-challenges')} />
        </Field>
        <Field id="pf-outcome" label="Outcome" hint="What was the result? Only what you can back up." error={errors.outcome}>
          <textarea rows={4} value={values.outcome} onChange={(e) => set('outcome', e.target.value)} {...bind('outcome', 'pf-outcome')} />
        </Field>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="pf-repo" label="Repository link (optional)" error={errors.repoUrl}>
          <input type="url" value={values.repoUrl} onChange={(e) => set('repoUrl', e.target.value)} {...bind('repoUrl', 'pf-repo')} />
        </Field>
        <Field id="pf-demo" label="Live demo link (optional)" error={errors.demoUrl}>
          <input type="url" value={values.demoUrl} onChange={(e) => set('demoUrl', e.target.value)} {...bind('demoUrl', 'pf-demo')} />
        </Field>
      </div>

      <Field id="pf-order" label="Display order" hint="Lower numbers appear first." error={errors.order}>
        <input
          type="number"
          step={1}
          value={values.orderText}
          onChange={(e) => set('orderText', e.target.value)}
          {...bind('order', 'pf-order')}
          className={`${fieldClass} sm:max-w-32`}
        />
      </Field>

      <div className="space-y-3">
        <label className="flex items-center gap-3 text-sm text-fg">
          <input
            type="checkbox"
            checked={values.published}
            onChange={(e) => set('published', e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          Published (visible to visitors)
        </label>
        <label className="flex items-center gap-3 text-sm text-fg">
          <input
            type="checkbox"
            checked={values.featured}
            onChange={(e) => set('featured', e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          Featured (shown on the home page)
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : isNew ? 'Create project' : 'Save changes'}
        </Button>
        <Link to="/admin/projects" className="text-sm text-muted hover:text-fg">
          Cancel
        </Link>
        {notice && (
          <p role="status" className="text-sm text-muted">
            {notice}
          </p>
        )}
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------
   Page wrapper: loads the project first when editing
   ------------------------------------------------------------------ */

export default function AdminProjectForm() {
  const { id } = useParams<{ id: string }>()
  const state = useAsync(() => (id ? getProjectForEdit(id) : Promise.resolve(null)), [id])

  return (
    <Container className="py-8">
      <Link to="/admin/projects" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-fg">
        <ArrowLeft size={16} aria-hidden="true" />
        All projects
      </Link>
      <h1 className="mb-8 text-2xl font-semibold">{id ? 'Edit project' : 'New project'}</h1>

      {!id && <ProjectFormFields initial={EMPTY} editingId={null} />}

      {id && state.status === 'loading' && (
        <p role="status" className="text-muted">
          Loading...
        </p>
      )}
      {id && state.status === 'error' && <p className="text-muted">The project could not be loaded. Please refresh.</p>}
      {id && state.status === 'success' && !state.data && <p className="text-muted">This project does not exist.</p>}
      {id && state.status === 'success' && state.data && (
        <ProjectFormFields key={state.data.id} initial={fromProject(state.data)} editingId={state.data.id} />
      )}
    </Container>
  )
}