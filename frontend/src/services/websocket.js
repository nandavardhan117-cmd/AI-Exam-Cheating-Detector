/**
 * WebSocket service for real-time exam monitoring.
 */

const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'

class WebSocketService {
  constructor() {
    this.ws = null
    this.listeners = new Map()
    this.reconnectAttempts = 0
    this.maxReconnects = 5
    this.reconnectDelay = 2000
    this.isConnected = false
  }

  connect({ token, role = 'student', examId = '' }) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return
    }

    const params = new URLSearchParams({ token, role })
    if (examId) params.set('exam_id', examId)
    const url = `${WS_BASE_URL}/ws/monitor?${params}`

    this.ws = new WebSocket(url)

    this.ws.onopen = () => {
      this.isConnected = true
      this.reconnectAttempts = 0
      this.emit('connected', { status: 'connected' })
    }

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        this.emit(data.type || 'message', data)
        this.emit('*', data) // Wildcard listener
      } catch {
        // ignore parse errors
      }
    }

    this.ws.onclose = () => {
      this.isConnected = false
      this.emit('disconnected', {})
      // Auto-reconnect
      if (this.reconnectAttempts < this.maxReconnects) {
        this.reconnectAttempts++
        setTimeout(() => this.connect({ token, role, examId }), this.reconnectDelay)
      }
    }

    this.ws.onerror = (error) => {
      this.emit('error', { error })
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
    return () => this.off(event, callback)
  }

  off(event, callback) {
    this.listeners.get(event)?.delete(callback)
  }

  emit(event, data) {
    this.listeners.get(event)?.forEach(cb => cb(data))
  }

  send(data) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    }
  }

  requestScore(examId) {
    this.send({ type: 'score_request', exam_id: examId })
  }

  ping() {
    this.send({ type: 'ping' })
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.listeners.clear()
    this.isConnected = false
  }
}

// Singleton
export const wsService = new WebSocketService()
