import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Github } from 'lucide-react'
import { ButtonLink, Container, Tag, buttonClasses } from '@/components/ui'
import { getProjectBySlug } from '@/features/projects/projectsService'
import { useAsync } from '@/lib/useAsync'
import type { Project } from '@/types'
import { trackExternalLink, trackProjectView } from '@/features/tracking/trackingService'

const STATUS_LABEL: Record<Project['status'], string> = {
  completed: 'Completed',
  ongoing: 'Ongoing',
}

/** The case study sections, in reading order. */
const SECTIONS: Array<{ key: 'objective' | 'architecture' | 'decisions' | 'challenges' | 'outcome'; title: string }> = [
  { key: 'objective', title: 'Objective' },
  { key: 'architecture', title: 'Architecture' },
  { key: 'decisions', title: 'Engineering decisions' },
  { key: 'challenges', title: 'Challenges' },
  { key: 'outcome', title: 'Outcome' },
]

export default function ProjectDetail() {
  const { slug } = useParams<{ slug: string }>()
  const state = useAsync(() => (slug ? getProjectBySlug(slug) : Promise.resolve(null)), [slug])

  const project = state.status === 'success' ? state.data : null

  useEffect(() => {
    document.title = project ? `${project.title} | Engineering Portfolio` : 'Project | Engineering Portfolio'
  }, [project])

  useEffect(() => {
  if (project) trackProjectView(project.id)
}, [project])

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
        <p className="mt-3 text-muted">The project could not be loaded. Please refresh and try again.</p>
      </Container>
    )
  }

  // Missing projects and unpublished drafts look identical to visitors on purpose.
  if (!project) {
    return (
      <Container className="py-16">
        <h1 className="text-3xl font-semibold">Project not found</h1>
        <p className="mt-3 text-muted">This project does not exist or is not published.</p>
        <Link to="/projects" className={buttonClasses('secondary', 'mt-6')}>
          Back to projects
        </Link>
      </Container>
    )
  }

  return (
    <Container className="py-16">
      <Link to="/projects" className="mb-8 inline-flex items-center gap-2 text-sm text-muted hover:text-fg">
        <ArrowLeft size={16} aria-hidden="true" />
        All projects
      </Link>

      <header className="border-b border-line pb-8">
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span>{project.category}</span>
          <span aria-hidden="true">&middot;</span>
          <span>{STATUS_LABEL[project.status]}</span>
        </div>
        <h1 className="text-3xl font-bold text-fg sm:text-4xl">{project.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{project.summary}</p>

        {(project.repoUrl || project.demoUrl) && (
          <div className="mt-6 flex flex-wrap gap-3">
            {project.repoUrl && (
              <ButtonLink onClick={()=>trackExternalLink('repo', project.id)} href={project.repoUrl} external variant="secondary">
                <Github size={16} aria-hidden="true" />
                Source code
              </ButtonLink>
            )}
            {project.demoUrl && (
              <ButtonLink href={project.demoUrl} onClick={()=> trackExternalLink('demo', project.id)} external variant="primary">
                <ExternalLink size={16} aria-hidden="true" />
                Live demo
              </ButtonLink>
            )}
          </div>
        )}
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_16rem]">
        <div className="space-y-10">
          {SECTIONS.map(({ key, title }) => {
            const text = project[key]
            if (!text) return null
            return (
              <section key={key} aria-labelledby={`${key}-heading`}>
                <h2 id={`${key}-heading`} className="mb-3 text-xl font-semibold text-fg">
                  {title}
                </h2>
                <p className="whitespace-pre-line leading-relaxed text-muted">{text}</p>
              </section>
            )
          })}
        </div>

        <aside aria-labelledby="tech-heading">
          <h2 id="tech-heading" className="mb-3 text-xl font-semibold text-fg">
            Technologies
          </h2>
          <ul className="flex flex-wrap gap-2">
            {project.techTags.map((tag) => (
              <li key={tag}>
                <Tag>{tag}</Tag>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </Container>
  )
}