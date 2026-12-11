import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Card, Container, SectionHeading, buttonClasses } from '@/components/ui'
import ProjectCard from '@/features/projects/ProjectCard'
import { getFeaturedProjects } from '@/features/projects/projectsService'
import { getProfile } from '@/features/profile/profileService'
import { useAsync } from '@/lib/useAsync'

export default function Home() {
  const state = useAsync(async () => {
    const [profile, featured] = await Promise.all([getProfile(), getFeaturedProjects()])
    return { profile, featured }
  })

  const name = state.status === 'success' ? state.data.profile?.name : undefined

  useEffect(() => {
    document.title = name ? `${name} | Engineering Portfolio` : 'Engineering Portfolio'
  }, [name])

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
        <p className="mt-3 text-muted">The page could not be loaded. Please refresh and try again.</p>
      </Container>
    )
  }

  const { profile, featured } = state.data

  return (
    <>
      {/* Introduction */}
      <section className="border-b border-line py-16 sm:py-24" aria-labelledby="intro-heading">
        <Container>
          <p className="mb-3 font-mono text-sm text-accent">Software engineer</p>
          <h1 id="intro-heading" className="text-4xl font-bold text-fg sm:text-5xl">
            {profile?.name ?? 'Welcome'}
          </h1>
          {profile?.headline && <p className="mt-4 max-w-2xl text-lg text-muted">{profile.headline}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/projects" className={buttonClasses('primary')}>
              View projects
            </Link>
            <Link to="/contact" className={buttonClasses('secondary')}>
              Get in touch
            </Link>
          </div>
        </Container>
      </section>

      {/* Engineering focus */}
      {profile && profile.focusAreas.length > 0 && (
        <section className="border-b border-line py-16" aria-labelledby="focus-heading">
          <Container>
            <SectionHeading id="focus-heading" title="Engineering focus" />
            <ul className="grid gap-4 sm:grid-cols-3">
              {profile.focusAreas.map((area) => (
                <li key={area}>
                  <Card className="h-full">
                    <p className="font-medium text-fg">{area}</p>
                  </Card>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* Featured projects */}
      <section className="py-16" aria-labelledby="featured-heading">
        <Container>
          <SectionHeading
            id="featured-heading"
            title="Featured projects"
            description="A selection of work, with the problem, decisions and outcome for each."
          />
          {featured.length === 0 ? (
            <p className="text-muted">No featured projects yet.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((project) => (
                <li key={project.id}>
                  <ProjectCard project={project} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8">
            <Link to="/projects" className={buttonClasses('ghost', '-ml-4')}>
              See all projects &rarr;
            </Link>
          </div>
        </Container>
      </section>
    </>
  )
}