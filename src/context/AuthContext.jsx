import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    api('/auth/me').then((d) => setUser(d.user)).catch(() => {}).finally(() => setReady(true))
  }, [])

  const login = async (identifier, password) => {
    const d = await api('/auth/login', { method: 'POST', data: { identifier, password } })
    setUser(d.user)
  }
  const register = async ({ email, password, nickname, phone }) => {
    await api('/auth/register', { method: 'POST', data: { email, password, nickname, phone } })
  }
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, ready, login, register, logout }}>{children}</AuthContext.Provider>
}
