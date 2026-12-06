import type { NewProject, Profile, Skill, Education, Experience } from '@/types'

/**
 * SAMPLE CONTENT for development only.
 * Everything below is placeholder text so the site has something to render.
 * Replace it with real, verifiable information through /admin.
 *
 * Document IDs are assigned by the seed script (projects use their slug).
 */

export const seedProfile: Omit<Profile, 'updatedAt'> = {
  name: 'Kipngetich Brian',
  headline: 'Sample headline: software engineer building practical web applications',
  about:
    'Sample text. This paragraph will describe your background, what you build and what you are looking for. ' +
    'Replace it with your own words from the admin area.',
  focusAreas: ['Sample focus: Web development', 'Sample focus: Cloud services', 'Sample focus: Automation'],
  location: 'Kenya',
  githubUrl: 'https://github.com/kipngetich204',
}

export const seedSkills: Omit<Skill, 'id'>[] = [
  { name: 'TypeScript', group: 'Languages', order: 1 },
  { name: 'Python', group: 'Languages', order: 2 },
  { name: 'React', group: 'Frontend', order: 3 },
  { name: 'Tailwind CSS', group: 'Frontend', order: 4 },
  { name: 'Firebase', group: 'Backend and Cloud', order: 5 },
  { name: 'Git and GitHub', group: 'Tools', order: 6 },
]

export const seedEducation: Omit<Education, 'id'>[] = [
  {
    institution: 'Sample University',
    qualification: 'Sample qualification in Computer Science',
    period: '2021 - 2025',
    description: 'Sample description of relevant coursework.',
    order: 1,
  },
]

export const seedExperience: Omit<Experience, 'id'>[] = [
  {
    organization: 'Sample Organization',
    role: 'Sample Role',
    period: '2025',
    description: 'Sample description of responsibilities and results.',
    order: 1,
  },
]

export const seedProjects: NewProject[] = [
  {
    slug: 'sample-task-tracker',
    title: 'Sample Project: Task Tracker',
    summary: 'A sample project used to test the project cards and filters.',
    category: 'Web App',
    techTags: ['React', 'TypeScript', 'Firebase'],
    status: 'completed',
    objective: 'Sample objective: help a small team track tasks in one place.',
    architecture: 'Sample architecture: single-page React client talking to Firestore.',
    decisions: 'Sample decision: chose Firestore for realtime updates and low setup cost.',
    challenges: 'Sample challenge: keeping data access rules simple and safe.',
    outcome: 'Sample outcome: a working prototype used for testing the layout.',
    repoUrl: 'https://github.com/kipngetich204',
    featured: true,
    published: true,
    order: 1,
  },
  {
    slug: 'sample-data-dashboard',
    title: 'Sample Project: Data Dashboard',
    summary: 'A sample dashboard project with no repository or demo link.',
    category: 'Data',
    techTags: ['Python', 'Pandas'],
    status: 'ongoing',
    objective: 'Sample objective: visualise a dataset for non-technical readers.',
    architecture: 'Sample architecture: Python data pipeline feeding a static report.',
    decisions: 'Sample decision: generate static pages instead of running a server.',
    challenges: 'Sample challenge: cleaning inconsistent source data.',
    outcome: 'Sample outcome: in progress.',
    featured: true,
    published: true,
    order: 2,
  },
  {
    slug: 'sample-automation-script',
    title: 'Sample Project: Automation Script',
    summary: 'A sample automation tool, to test filtering by category.',
    category: 'Automation',
    techTags: ['Python', 'GitHub Actions'],
    status: 'completed',
    objective: 'Sample objective: automate a repetitive weekly task.',
    architecture: 'Sample architecture: scheduled workflow running a Python script.',
    decisions: 'Sample decision: used a scheduled workflow instead of a server.',
    challenges: 'Sample challenge: handling failures without manual checks.',
    outcome: 'Sample outcome: removed a manual weekly step.',
    featured: false,
    published: true,
    order: 3,
  },
  {
    slug: 'sample-unpublished-draft',
    title: 'Sample Project: Unpublished Draft',
    summary: 'A draft that visitors must never see. Used to test the draft rule.',
    category: 'Web App',
    techTags: ['React'],
    status: 'ongoing',
    objective: 'Sample objective.',
    architecture: 'Sample architecture.',
    decisions: 'Sample decisions.',
    challenges: 'Sample challenges.',
    outcome: 'Sample outcome.',
    featured: false,
    published: false,
    order: 4,
  },
]