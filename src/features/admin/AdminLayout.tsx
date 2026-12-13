import { Link, NavLink, Outlet } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui'
import { useAuth } from '@/features/admin/AuthContext'
import { signOutOwner } from '@/features/admin/auth'

// Items are added here as each admin page is built.
const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/projects', label: 'Projects', end: false },
  { to: '/admin/cv', label: 'CV', end: false },
]

function navClass({ isActive }: { isActive: boolean }): string {
  return [
    'rounded px-3 py-2 text-sm transition-colors duration-150',
    isActive ? 'bg-surface text-fg' : 'text-muted hover:text-fg',
  ].join(' ')
}

export default function AdminLayout() {
  const auth = useAuth()
  const email = auth.status === 'owner' ? auth.user.email : null

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-line bg-page md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-4 md:flex-col md:items-start md:gap-1">
          <span className="font-semibold text-fg">Admin</span>
          <Link to="/" className="text-sm text-muted hover:text-fg">
            View site
          </Link>
        </div>

        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-4 border-b border-line px-4 py-3">
          {email && <span className="truncate text-sm text-muted">{email}</span>}
          <Button variant="secondary" onClick={() => void signOutOwner()}>
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </Button>
        </header>

        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}