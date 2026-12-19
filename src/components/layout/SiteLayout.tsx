import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Download, Menu, X } from 'lucide-react'
import { ButtonLink, Container } from '@/components/ui'
import { getProfile } from '@/features/profile/profileService'
import type { Profile } from '@/types'
import { trackCvDownload, trackExternalLink } from '@/features/tracking/trackingService'

// The CV is a static file served from /public/cv/ (the free plan has no Storage).
// Later this value will come from the config/cv document.
const CV_PATH = '/cv/Kipngetich-Brian-CV.pdf'

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/skills', label: 'Skills', end: false },
  { to: '/about', label: 'About', end: false },
  { to: '/contact', label: 'Contact', end: false },
]

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return [
    'rounded px-3 py-2 text-sm transition-colors duration-150',
    isActive ? 'text-fg' : 'text-muted hover:text-fg',
  ].join(' ')
}

export default function SiteLayout() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  // Footer links come from the profile. A failure here must never break the page.
  useEffect(() => {
    getProfile()
      .then(setProfile)
      .catch(() => setProfile(null))
  }, [])

  const name = profile?.name ?? 'Kipngetich Brian'

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-page"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-page">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" className="font-semibold text-fg" onClick={() => setMenuOpen(false)}>
            {name}
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
            <ButtonLink href={CV_PATH} download variant="secondary" className="ml-3">
              <Download size={16} aria-hidden="true" />
              CV
            </ButtonLink>
          </nav>

          <button
            type="button"
            className="rounded p-2 text-muted hover:text-fg md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </Container>

        {menuOpen && (
          <nav id="mobile-menu" aria-label="Main" className="border-t border-line bg-page md:hidden">
            <Container className="flex flex-col py-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={navLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}
              <ButtonLink href={CV_PATH} download variant="secondary" className="my-2">
                <Download size={16} aria-hidden="true" />
                Download CV
              </ButtonLink>
            </Container>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <Container className="flex flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {name}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {profile?.githubUrl && (
              <li>
                <a className="hover:text-fg" href={profile.githubUrl} target="_blank" onClick={()=> trackExternalLink('github')} rel="noopener noreferrer">
                  GitHub
                </a>
              </li>
            )}
            {profile?.linkedinUrl && (
              <li>
                <a className="hover:text-fg" href={profile.linkedinUrl} target="_blank" onClick={()=> trackExternalLink('linkedin')} rel="noopener noreferrer">
                  LinkedIn
                </a>
              </li>
            )}
            {profile?.email && (
              <li>
                <a className="hover:text-fg" onClick={()=> trackExternalLink('email')} href={`mailto:${profile.email}`}>
                  Email
                </a>
              </li>
            )}
            <li>
              <Link className="hover:text-fg" to="/privacy">
                Privacy
              </Link>
            </li>
          </ul>
        </Container>
      </footer>
    </div>
  )
}