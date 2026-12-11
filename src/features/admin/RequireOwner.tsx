import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/admin/AuthContext'
import { signOutOwner } from '@/features/admin/auth'

/**
 * Route guard. Only a signed-in owner sees the admin pages.
 * This is a convenience for the interface: the Firestore rules are what
 * actually protect the data, even if someone bypassed this check.
 */
export default function RequireOwner() {
  const auth = useAuth()
  const location = useLocation()

  // A signed-in account that is not the owner gets signed out straight away.
  useEffect(() => {
    if (auth.status === 'not-owner') void signOutOwner()
  }, [auth.status])

  if (auth.status === 'loading') {
    return (
      <p role="status" className="p-8 text-muted">
        Checking access...
      </p>
    )
  }

  if (auth.status === 'owner') return <Outlet />

  return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
}