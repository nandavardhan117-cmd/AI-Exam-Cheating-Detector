/**
 * Authentication service — register, login, logout.
 */
import api from './api'

export const authService = {
  async register(name, email, password, role = 'student') {
    const response = await api.post('/auth/register', { name, email, password, role })
    return response.data
  },

  async login(email, password) {
    const response = await api.post('/auth/login', { email, password })
    return response.data
  },

  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email })
    return response.data
  },

  saveSession(token, user) {
    localStorage.setItem('proctor_token', token)
    localStorage.setItem('proctor_user', JSON.stringify(user))
  },

  clearSession() {
    localStorage.removeItem('proctor_token')
    localStorage.removeItem('proctor_user')
  },

  getToken() {
    return localStorage.getItem('proctor_token')
  },

  getUser() {
    try {
      const u = localStorage.getItem('proctor_user')
      return u ? JSON.parse(u) : null
    } catch {
      return null
    }
  },

  isAuthenticated() {
    return !!this.getToken()
  },
}
