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
/** Wraps every route so each navigation starts at the top of the page. */
function Root() {
  return (
    <>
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
    ],
  },
]) 