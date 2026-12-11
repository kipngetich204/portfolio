import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Container, SectionHeading, Button } from '@/components/ui'
import ProjectCard from '@/features/projects/ProjectCard'
import { getPublishedProjects } from '@/features/projects/projectsService'
import { useAsync } from '@/lib/useAsync'

function unique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}

export default function Projects() {
  const state = useAsync(getPublishedProjects)
  const [params, setParams] = useSearchParams()

  useEffect(() => {
    document.title = 'Projects | Engineering Portfolio'
  }, [])

  const projects = state.status === 'success' ? state.data : []
  const categories = useMemo(() => unique(projects.map((p) => p.category)), [projects])
  const technologies = useMemo(() => unique(projects.flatMap((p) => p.techTags)), [projects])

  // Ignore values in the URL that do not match any real option.
  const rawCategory = params.get('category')
  const rawTech = params.get('tech')
  const category = rawCategory && categories.includes(rawCategory) ? rawCategory : null
  const tech = rawTech && technologies.includes(rawTech) ? rawTech : null

  const filtered = projects.filter(
    (p) => (!category || p.category === category) && (!tech || p.techTags.includes(tech)),
  )

  function setFilter(key: 'category' | 'tech', value: string | null) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  if (state.status === 'loading') {
    return (
      <Container className="py-16">
        <p className="text-muted" role="status">
          Loading...
        </p>
      </Container>
    )
  }

  if (state.status === 'error') {
    return (
      <Container className="py-16">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-muted">The projects could not be loaded. Please refresh and try again.</p>
      </Container>
    )
  }

  const filtersActive = Boolean(category || tech)

  return (
    <Container className="py-16">
      <h1 className="sr-only">Projects</h1>
      <SectionHeading
        title="Projects"
        description="Completed and ongoing work. Open a project for the objective, architecture, decisions and outcome."
      />

      {projects.length > 0 && (
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            <Button
              variant={category ? 'secondary' : 'primary'}
              aria-pressed={!category}
              onClick={() => setFilter('category', null)}
            >
              All
            </Button>
            {categories.map((c) => (
              <Button
                key={c}
                variant={category === c ? 'primary' : 'secondary'}
                aria-pressed={category === c}
                onClick={() => setFilter('category', c)}
              >
                {c}
              </Button>
            ))}
          </div>

          <div className="flex items-end gap-3">
            <div>
              <label htmlFor="tech-filter" className="mb-1 block text-xs text-muted">
                Technology
              </label>
              <select
                id="tech-filter"
                value={tech ?? ''}
                onChange={(e) => setFilter('tech', e.target.value || null)}
                className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-fg"
              >
                <option value="">All technologies</option>
                {technologies.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            {filtersActive && (
              <Button variant="ghost" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </Button>
            )}
          </div>
        </div>
      )}

      <p className="mb-4 text-sm text-muted" aria-live="polite">
        {projects.length === 0
          ? 'No projects published yet.'
          : `Showing ${filtered.length} of ${projects.length} projects`}
      </p>

      {filtered.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>
      )}

      {projects.length > 0 && filtered.length === 0 && (
        <p className="text-muted">No projects match these filters. Try clearing one of them.</p>
      )}
    </Container>
  )
}