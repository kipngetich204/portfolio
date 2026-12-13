import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from 'firebase/auth'
import { isOwner, subscribeToAuth } from '@/features/admin/auth'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'owner'; user: User }
  | { status: 'not-owner'; user: User }

const AuthContext = createContext<AuthState>({ status: 'loading' })

export const  AuthProvider= ({ children }: { children: ReactNode })=> {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    return subscribeToAuth((user) => {
      if (!user) setState({ status: 'signed-out' })
      else if (isOwner(user)) setState({ status: 'owner', user })
      else setState({ status: 'not-owner', user })
    })
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  return useContext(AuthContext)
}