import { createBrowserRouter, Link, Outlet, ScrollRestoration } from 'react-router-dom'
import SiteLayout from '@/components/layout/SiteLayout'
import { Container, buttonClasses } from '@/components/ui'
import Home from '@/pages/Home'
import Projects from '@/pages/Projects'
import ProjectDetail from '@/pages/ProjectDetail'
import Skills from '@/pages/Skills'
import About from '@/pages/About'
import Privacy from '@/pages/Privacy'
import Contact from '@/pages/Contact'
import { adminRoutes } from '@/features/admin/routes'
import { Button } from '@/components/ui'
import { useAuth } from '@/features/admin/AuthContext'
import { createProject, deleteProject, updateProject } from '@/features/admin/projectsAdminService'
import TrackPageViews from '@/features/tracking/TrackPageViews'
const base = {
  title: 'Temp Test', summary: 's', category: 'Test', techTags: ['x'], status: 'ongoing' as const,
  objective: 'o', architecture: 'a', decisions: 'd', challenges: 'c', outcome: 'out',
  featured: false, published: false, order: 99,
}

function TempAdminTest() {
  const auth = useAuth()
  if (auth.status !== 'owner') return null
  const uid = auth.user.uid
  const log = (label: string) => (r: unknown) => console.log(label, r)
  const fail = (e: unknown) => console.error(e)
  return (
    <Container className="flex flex-wrap gap-3 py-8">
      <Button onClick={() => createProject(uid, 'temp-test', base).then(log('created')).catch(fail)}>1 Create</Button>
      <Button onClick={() => updateProject(uid, 'temp-test', { ...base, title: 'Temp Test Edited' }).then(log('changed:')).catch(fail)}>2 Update</Button>
      <Button onClick={() => updateProject(uid, 'temp-test', { ...base, title: 'Temp Test Edited' }).then(log('changed:')).catch(fail)}>3 Save again (no change)</Button>
      <Button onClick={() => createProject(uid, 'temp-test', base).then(log('created')).catch(fail)}>4 Create again (duplicate)</Button>
      <Button variant="secondary" onClick={() => deleteProject(uid, 'temp-test').then(log('deleted')).catch(fail)}>5 Delete</Button>
    </Container>
  )
}
/** Wraps every route so each navigation starts at the top of the page. */
function Root() {
  return (
    <>
    <TrackPageViews />
      <Outlet />
      <ScrollRestoration />
    </>
  )
}

/** Temporary stand-in until each real page is built. */
function Placeholder({ title }: { title: string }) {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-3 text-muted">This page is not built yet.</p>
    </Container>
  )  
}

function NotFound() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-3 text-muted">The page you are looking for does not exist or has moved.</p>
      <Link to="/" className={buttonClasses('secondary', 'mt-6')}>
        Back to home
      </Link>
    </Container>
  )
}

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      {
        element: <SiteLayout />,
        children: [
          { index: true, element: <TempAdminTest /> },
          { path: 'contact', element: <Contact /> },
          { path: 'privacy', element: <Privacy /> },
          { path: 'about', element: <About /> },
          { path: 'skills', element: <Skills /> },
          { path: 'projects/:slug', element: <ProjectDetail /> },
          { path: 'projects', element: <Projects /> },
          { index: true, element: <Home /> },
          { index: true, element: <Placeholder title="Home" /> },
          { path: 'projects', element: <Placeholder title="Projects" /> },
          { path: 'projects/:slug', element: <Placeholder title="Project detail" /> },
          { path: 'skills', element: <Placeholder title="Skills" /> },
          { path: 'about', element: <Placeholder title="About" /> },
          { path: 'contact', element: <Placeholder title="Contact" /> },
          { path: 'privacy', element: <Placeholder title="Privacy" /> },
          { path: '*', element: <NotFound /> },
        ],
      },
      // /admin routes are added in Slice 3, outside SiteLayout.
      adminRoutes,
    ],
  },
]) 