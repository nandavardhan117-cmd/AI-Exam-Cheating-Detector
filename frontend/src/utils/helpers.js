// Utility helper functions

/**
 * Format a date as a readable string
 */
export const formatDate = (date) => {
  if (!date) return 'N/A'
  const d = new Date(date)
  return d.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

/**
 * Format duration in seconds to MM:SS
 */
export const formatDuration = (seconds) => {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/**
 * Truncate text to a given length
 */
export const truncate = (str, len = 50) =>
  str?.length > len ? str.slice(0, len) + '...' : str

/**
 * Convert a base64 data URL to a Blob
 */
export const dataURLToBlob = (dataURL) => {
  const arr = dataURL.split(',')
  const mime = arr[0].match(/:(.*?);/)[1]
  const bstr = atob(arr[1])
  let n = bstr.length
  const u8arr = new Uint8Array(n)
  while (n--) u8arr[n] = bstr.charCodeAt(n)
  return new Blob([u8arr], { type: mime })
}

/**
 * Clamp a number between min and max
 */
export const clamp = (val, min, max) => Math.min(Math.max(val, min), max)

/**
 * Debounce a function
 */
export const debounce = (fn, delay) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

/**
 * Get user initials from name
 */
export const getInitials = (name) => {
  if (!name) return '?'
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

/**
 * Generate a random ID
 */
export const generateId = () => Math.random().toString(36).slice(2, 10)

/**
 * Get a color for a violation type
 */
export const getViolationColor = (type) => {
  const colors = {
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
  return colors[type] || '#6366f1'
}

/**
 * Convert score 0-100 to color string
 */
export const scoreToColor = (score) => {
  if (score <= 30) return '#10b981'
  if (score <= 60) return '#f59e0b'
  if (score <= 85) return '#f97316'
  return '#ef4444'
}

/**
 * Get verdict label from score
 */
export const scoreToVerdict = (score) => {
  if (score <= 30) return { label: 'Clean', color: '#10b981' }
  if (score <= 60) return { label: 'Warning', color: '#f59e0b' }
  if (score <= 85) return { label: 'Suspicious', color: '#f97316' }
  return { label: 'Cheating', color: '#ef4444' }
}
