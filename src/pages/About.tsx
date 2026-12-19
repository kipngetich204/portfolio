import { useEffect } from 'react'
import { Download } from 'lucide-react'
import { ButtonLink, Card, Container, SectionHeading } from '@/components/ui'
import { getEducation, getExperience, getProfile } from '@/features/profile/profileService'
import { useAsync } from '@/lib/useAsync'
import { getCvUrl } from '@/features/profile/cvService'
import { trackCvDownload, trackExternalLink } from '@/features/tracking/trackingService'
export default function About() {
  const state = useAsync(async () => {
const [profile, education, experience, cvUrl] = await Promise.all([
  getProfile(), getEducation(), getExperience(), getCvUrl(),
])
return { profile, education, experience, cvUrl }
  })

  useEffect(() => {
    document.title = 'About | Engineering Portfolio'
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
        <p className="mt-3 text-muted">This page could not be loaded. Please refresh and try again.</p>
      </Container>
    )
  }

  const { profile, education, experience, cvUrl } = state.data

  return (
    <Container className="py-16">
      <h1 className="sr-only">About</h1>

      <section aria-labelledby="about-heading">
        <SectionHeading id="about-heading" title="About" />
        {profile ? (
          <>
            <p className="max-w-2xl whitespace-pre-line leading-relaxed text-muted">{profile.about}</p>
            {profile.location && <p className="mt-4 text-sm text-muted">Based in {profile.location}</p>}
          </>
        ) : (
          <p className="text-muted">Profile information has not been added yet.</p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href={cvUrl}  onClick={trackCvDownload}  download variant="primary">
            <Download size={16} aria-hidden="true" />
            Download CV
          </ButtonLink>
          {profile?.githubUrl && (
            <ButtonLink href={profile.githubUrl} onClick={()=> trackExternalLink('github')}  external variant="secondary">
              GitHub
            </ButtonLink>
          )}
          {profile?.linkedinUrl && (
            <ButtonLink onClick={()=>trackExternalLink('linkedin')} href={profile.linkedinUrl} external variant="secondary">
              LinkedIn
            </ButtonLink>
          )}
        </div>
      </section>

      {experience.length > 0 && (
        <section className="mt-16" aria-labelledby="experience-heading">
          <SectionHeading id="experience-heading" title="Experience" />
          <ul className="space-y-4">
            {experience.map((item) => (
              <li key={item.id}>
                <Card>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="font-semibold text-fg">{item.role}</h3>
                    <p className="text-sm text-muted">{item.period}</p>
                  </div>
                  <p className="text-sm text-muted">{item.organization}</p>
                  {item.description && <p className="mt-3 text-sm text-muted">{item.description}</p>}
                </Card>
              </li>
            ))}
          </ul>\ 
        </section>
      )}

      {education.length > 0 && (
        <section className="mt-16" aria-labelledby="education-heading">
          <SectionHeading id="education-heading" title="Education" />
          <ul className="space-y-4">
            {education.map((item) => (
              <li key={item.id}>
                <Card>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="font-semibold text-fg">{item.qualification}</h3>
                    <p className="text-sm text-muted">{item.period}</p>
                  </div>
                  <p className="text-sm text-muted">{item.institution}</p>
                  {item.description && <p className="mt-3 text-sm text-muted">{item.description}</p>}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  )
}