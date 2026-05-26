/**
 * useWebSocket — Real-time WebSocket connection hook.
 */
import { useEffect, useRef, useCallback } from 'react'
import { wsService } from '../services/websocket'
import { useAuth } from '../context/AuthContext'

export function useWebSocket({ role = 'student', examId = '', onMessage, enabled = true } = {}) {
  const { token } = useAuth()
  const unsubscribeRef = useRef([])

  useEffect(() => {
    if (!enabled || !token) return

    wsService.connect({ token, role, examId })

    if (onMessage) {
      const unsub = wsService.on('*', onMessage)
      unsubscribeRef.current.push(unsub)
    }

    return () => {
      unsubscribeRef.current.forEach(fn => fn())
      unsubscribeRef.current = []
    }
  }, [token, role, examId, enabled])

  const on = useCallback((event, callback) => {
    const unsub = wsService.on(event, callback)
    unsubscribeRef.current.push(unsub)
    return unsub
  }, [])

  const send = useCallback((data) => wsService.send(data), [])
  const disconnect = useCallback(() => wsService.disconnect(), [])

  return { on, send, disconnect, isConnected: wsService.isConnected }
}
