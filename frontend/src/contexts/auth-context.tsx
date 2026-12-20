import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { authStorage, type StoredUser } from '../lib/auth-storage'
import { login as loginRequest } from '../services/auth.service'

interface AuthContextValue {
  user: StoredUser | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StoredUser | null>(() => authStorage.getUser())
  const navigate = useNavigate()

  const login = useCallback(async (email: string, password: string) => {
    const response = await loginRequest(email, password)
    authStorage.save(response.accessToken, response.user)
    setUser(response.user)
  }, [])

  const logout = useCallback(() => {
    authStorage.clear()
    setUser(null)
    navigate('/login')
  }, [navigate])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user && authStorage.getToken()),
      login,
      logout,
    }),
    [user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
