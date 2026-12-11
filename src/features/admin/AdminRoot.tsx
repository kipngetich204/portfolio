import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { AuthProvider } from '@/features/admin/AuthContext'

/** Wraps every admin page with authentication state and keeps search engines out. */
export default function AdminRoot() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    document.title = 'Admin'
    return () => {
      meta.remove()
    }
  }, [])

  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}