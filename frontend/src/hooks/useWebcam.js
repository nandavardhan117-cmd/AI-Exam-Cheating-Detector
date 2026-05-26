/**
 * useWebcam — Manages webcam stream initialization and screenshot capture.
 * Wraps react-webcam ref utilities with permission state tracking.
 */
import { useRef, useState, useCallback } from 'react'

export function useWebcam({ width = 640, height = 480, facingMode = 'user' } = {}) {
  const webcamRef = useRef(null)
  const [permission, setPermission] = useState('pending') // pending | granted | denied
  const [stream, setStream] = useState(null)
  const [error, setError] = useState(null)

  const videoConstraints = { width, height, facingMode }

  const onUserMedia = useCallback((mediaStream) => {
    setStream(mediaStream)
    setPermission('granted')
    setError(null)
  }, [])

  const onUserMediaError = useCallback((err) => {
    setPermission('denied')
    setError(err?.message || 'Camera access denied')
  }, [])

  const capture = useCallback(() => {
    if (!webcamRef.current) return null
    return webcamRef.current.getScreenshot()
  }, [])

  const stopStream = useCallback(() => {
    stream?.getTracks().forEach(track => track.stop())
    setStream(null)
  }, [stream])

  return {
    webcamRef,
    permission,
    error,
    stream,
    capture,
    stopStream,
    onUserMedia,
    onUserMediaError,
    videoConstraints,
  }
}
