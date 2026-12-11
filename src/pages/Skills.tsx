import { useEffect } from 'react'
import { Card, Container, SectionHeading, Tag } from '@/components/ui'
import { getSkills, groupSkills } from '@/features/profile/profileService'
import { useAsync } from '@/lib/useAsync'

export default function Skills() {
  const state = useAsync(getSkills)

  useEffect(() => {
    document.title = 'Skills | Engineering Portfolio'
  }, [])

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
        <p className="mt-3 text-muted">The skills could not be loaded. Please refresh and try again.</p>
      </Container>
    )
  }

  const groups = Object.entries(groupSkills(state.data))

  return (
    <Container className="py-16">
      <h1 className="sr-only">Skills</h1>
      <SectionHeading title="Skills" description="Languages, tools and technologies I work with." />

      {groups.length === 0 ? (
        <p className="text-muted">No skills added yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {groups.map(([group, skills]) => (
            <li key={group}>
              <Card className="h-full">
                <h2 className="mb-4 text-lg font-semibold text-fg">{group}</h2>
                <ul className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <li key={skill.id}>
                      <Tag>{skill.name}</Tag>
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}