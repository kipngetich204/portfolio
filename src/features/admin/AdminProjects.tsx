import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button, Card, Container, Tag, buttonClasses } from '@/components/ui'
import { useAuth } from '@/features/admin/AuthContext'
import {
  deleteProject,
  listAllProjects,
  projectToInput,
  updateProject,
} from '@/features/admin/projectsAdminService'
import { useAsync } from '@/lib/useAsync'
import type { Project } from '@/types'

export default function AdminProjects() {
  const auth = useAuth()
  const [version, setVersion] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const state = useAsync(listAllProjects, [version])

  if (auth.status !== 'owner') return null
  const uid = auth.user.uid

  /** Runs one change, then reloads the list. Only one change runs at a time. */
  async function run(id: string, action: () => Promise<unknown>) {
    if (busyId) return
    setBusyId(id)
    setError(null)
    try {
      await action()
      setConfirmId(null)
      setVersion((v) => v + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The change could not be saved.')
    } finally {
      setBusyId(null)
    }
  }

  function toggle(project: Project, key: 'published' | 'featured') {
    return run(project.id, () => updateProject(uid, project.id, { ...projectToInput(project), [key]: !project[key] }))
  }

  return (
    <Container className="py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <Link to="/admin/projects/new" className={buttonClasses('primary')}>
          <Plus size={16} aria-hidden="true" />
          New project
        </Link>
      </div>

      {error && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {error}
        </p>
      )}

      {state.status === 'loading' && (
        <p role="status" className="text-muted">
          Loading...
        </p>
      )}

      {state.status === 'error' && <p className="text-muted">The projects could not be loaded. Please refresh.</p>}

      {state.status === 'success' && state.data.length === 0 && (
        <p className="text-muted">No projects yet. Create the first one.</p>
      )}

      {state.status === 'success' && state.data.length > 0 && (
        <ul className="space-y-3">
          {state.data.map((project) => {
            const busy = busyId === project.id
            const confirming = confirmId === project.id
            return (
              <li key={project.id}>
                <Card className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate font-medium text-fg">{project.title}</h2>
                      <Tag>{project.published ? 'Published' : 'Draft'}</Tag>
                      {project.featured && <Tag>Featured</Tag>}
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {project.category} &middot; order {project.order} &middot; /{project.slug}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" disabled={busy} onClick={() => toggle(project, 'published')}>
                      {project.published ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button variant="secondary" disabled={busy} onClick={() => toggle(project, 'featured')}>
                      {project.featured ? 'Unfeature' : 'Feature'}
                    </Button>
                    <Link to={`/admin/projects/${project.id}`} className={buttonClasses('secondary')}>
                      Edit
                    </Link>

                    {confirming ? (
                      <>
                        <Button
                          variant="secondary"
                          disabled={busy}
                          className="border-danger text-danger hover:border-danger hover:text-danger"
                          onClick={() => run(project.id, () => deleteProject(uid, project.id))}
                        >
                          {busy ? 'Deleting...' : 'Confirm delete'}
                        </Button>
                        <Button variant="ghost" disabled={busy} onClick={() => setConfirmId(null)}>
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button variant="ghost" disabled={busy} onClick={() => setConfirmId(project.id)}>
                        Delete
                      </Button>
                    )}
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </Container>
  )
}