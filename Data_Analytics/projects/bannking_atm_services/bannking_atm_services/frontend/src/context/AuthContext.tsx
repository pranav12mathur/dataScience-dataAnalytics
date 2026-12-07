import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import api, { setAccessToken } from '../services/api'

type User = { id: string; email: string; full_name: string; role: 'customer' | 'administrator' }
type AuthState = { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; register: (email: string, fullName: string, password: string) => Promise<void>; updateUser: (user: User) => void; logout: () => Promise<void> }
const AuthContext = createContext<AuthState | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api.post('/auth/refresh').then(({ data }) => { setAccessToken(data.access_token); setUser(data.user) }).catch(() => setAccessToken(null)).finally(() => setLoading(false))
  }, [])
  const value = useMemo<AuthState>(() => ({ user, loading,
    login: async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); setAccessToken(data.access_token); setUser(data.user) },
    register: async (email, full_name, password) => { await api.post('/auth/register', { email, full_name, password }); const { data } = await api.post('/auth/login', { email, password }); setAccessToken(data.access_token); setUser(data.user) },
    updateUser: (nextUser) => setUser(nextUser),
    logout: async () => { try { await api.post('/auth/logout') } finally { setAccessToken(null); setUser(null) } },
  }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth must be inside AuthProvider'); return context }
