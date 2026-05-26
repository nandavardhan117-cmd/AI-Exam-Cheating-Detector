// API constants and shared configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
export const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'

export const VIOLATION_LABELS = {
  no_face: '👁️ No Face Detected',
  multiple_faces: '👥 Multiple Faces',
  looking_away: '👀 Looking Away',
  phone_detected: '📱 Phone Detected',
  tab_switch: '🔄 Tab Switch',
  fullscreen_exit: '⛶ Fullscreen Exit',
  talking_detected: '🗣️ Talking Detected',
  suspicious_emotion: '😰 Suspicious Emotion',
  head_turned: '↩️ Head Turned',
}

export const VIOLATION_COLORS = {
  no_face: '#f59e0b',
  multiple_faces: '#ef4444',
  looking_away: '#f59e0b',
  phone_detected: '#ef4444',
  tab_switch: '#f97316',
  fullscreen_exit: '#f97316',
  talking_detected: '#8b5cf6',
  suspicious_emotion: '#ec4899',
  head_turned: '#06b6d4',
}

export const CHEATING_SCORE_LEVELS = {
  safe: { max: 30, label: 'Safe', color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
  warning: { max: 60, label: 'Warning', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  suspicious: { max: 85, label: 'Suspicious', color: '#f97316', bg: 'rgba(249,115,22,0.1)' },
  critical: { max: 100, label: 'Critical', color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
}

export const getScoreLevel = (score) => {
  if (score <= 30) return CHEATING_SCORE_LEVELS.safe
  if (score <= 60) return CHEATING_SCORE_LEVELS.warning
  if (score <= 85) return CHEATING_SCORE_LEVELS.suspicious
  return CHEATING_SCORE_LEVELS.critical
}

export const ROLES = { STUDENT: 'student', ADMIN: 'admin' }

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  STUDENT_DASHBOARD: '/dashboard',
  EXAM: '/exam/:examId',
  ADMIN_DASHBOARD: '/admin',
  NOT_FOUND: '*',
}
