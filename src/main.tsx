import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import '@/index.css'
import '@/lib/firebase'
import Preview from '@/Preview'
import { Card } from './components/layout/ProjectCard.tsx'
/* createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Preview/>
  </StrictMode>,
) */

/* import { BrowserRouter, Route, Routes } from 'react-router-dom'
import SiteLayout from '@/components/layout/SiteLayout'

const page = (title: string) => <p className="mx-auto max-w-5xl px-4 py-12">{title} placeholder</p>

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={page('Home')} />
          <Route path="projects" element={page('Projects')} />
          <Route path="skills" element={page('Skills')} />
          <Route path="about" element={page('About')} />
          <Route path="contact" element={page('Contact')} />
          <Route path="privacy" element={page('Privacy')} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
) */

import { RouterProvider } from 'react-router-dom'
import '@/index.css'
import { router } from '@/app/router'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    {/* <Card/> */}
  </StrictMode>,
)
import { getPublishedProjects, getFeaturedProjects, getProjectBySlug } from '@/features/projects/projectsService'

getPublishedProjects().then((p) => console.log('published:', p.map((x) => x.slug)))
getFeaturedProjects().then((p) => console.log('featured:', p.map((x) => x.slug)))
getProjectBySlug('sample-unpublished-draft').then((p) => console.log('draft:', p))
getProjectBySlug('does-not-exist').then((p) => console.log('missing:', p))

import { getProfile, getSkills, groupSkills, getEducation, getExperience } from '@/features/profile/profileService'

getProfile().then((p) => console.log('profile:', p?.name, '|', p?.headline))
getSkills().then((s) => console.log('skills:', s.length, Object.keys(groupSkills(s))))
getEducation().then((e) => console.log('education:', e.length))
getExperience().then((e) => console.log('experience:', e.length));

import { diffFields, summarize } from '@/features/audit/auditService'

const before = { title: 'A', tags: ['x'], note: undefined, updatedAt: 1 }
const after = { title: 'B', tags: ['x', 'y'], note: 'n', updatedAt: 2 }
const changes = diffFields(before, after)
console.log('changed:', changes)
console.log('same:', diffFields({ a: 1, tags: ['x'] }, { a: 1, tags: ['x'] }))
console.log('summary:', summarize('update', 'project', 'My App', changes))
console.log('create:', diffFields(null, { title: 'New' }))
const url = new URL("https://www.bing.com/search?q=reactnode&cvid=6e83f80eff4f4221871b9d7cd68af808&gs_lcrp=EgRlZGdlKgYIABBFGDkyBggAEEUYOTIGCAEQABhAMgYIAhAAGEAyBggDEAAYQDIGCAQQABhAMgYIBRAAGEDSAQgyNDYwajBqOagCCLACAQ&FORM=ANAB01&PC=U531")

console.log(url)