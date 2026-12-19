import type { RouteObject } from 'react-router-dom'
import { Container } from '@/components/ui'

/**
 * All /admin routes. Every page is loaded on demand with import(), so none of
 * the admin code (or the Firebase Auth SDK) is part of the public bundle.
 * This file must not import auth.ts or AuthContext.tsx directly.
 */
export const adminRoutes: RouteObject = {
  path: 'admin',
  lazy: async () => ({ Component: (await import('./AdminRoot')).default }),
  children: [
    {
      path: 'login',
      lazy: async () => ({ Component: (await import('./AdminLogin')).default }),
    },
    {
      // Everything below requires the signed-in owner.
      lazy: async () => ({ Component: (await import('./RequireOwner')).default }),
      children: [
        {
          lazy: async () => ({ Component: (await import('./AdminLayout')).default }),
          children: [
            {
              index: true,
              element: (
                <Container className="py-8">
                  <h1 className="text-2xl font-semibold">Overview</h1>
                  <p className="mt-3 text-muted">
                    Content management, activity and audit pages will appear here as they are built.
                  </p>
                </Container>
              ),
            },
            {
  path: 'projects',
  lazy: async () => ({ Component: (await import('./AdminProjects')).default }),
},
{
  path: 'profile',
  lazy: async () => ({ Component: (await import('./AdminProfile')).default }),
},
{
  path: 'projects/new',
  lazy: async () => ({ Component: (await import('./AdminProjectForm')).default }),
},
{
  path: 'projects/:id',
  lazy: async () => ({ Component: (await import('./AdminProjectForm')).default }),
},
{
  path: 'activity',
  lazy: async () => ({ Component: (await import('./AdminActivity')).default }),
},
{
  path: 'audit',
  lazy: async () => ({ Component: (await import('./AdminAudit')).default }),
},
{
  path: 'messages',
  lazy: async () => ({ Component: (await import('./AdminMessages')).default }),
},
{
  index: true,
  lazy: async () => ({ Component: (await import('./AdminOverview')).default }),
},
{
  path: 'cv',
  lazy: async () => ({ Component: (await import('./AdminCv')).default }),
},
          ],
        },
      ],
    },
  ],
}