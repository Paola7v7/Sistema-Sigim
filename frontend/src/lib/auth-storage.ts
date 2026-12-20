const TOKEN_KEY = 'sigim.accessToken'
const USER_KEY = 'sigim.user'

export interface StoredUser {
  id: string
  email: string
  fullName: string
  role: string
  department: string | null
  barrio: { id: string; name: string } | null
}

export const authStorage = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  },
  getUser(): StoredUser | null {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as StoredUser
    } catch {
      return null
    }
  },
  save(token: string, user: StoredUser) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },
}
