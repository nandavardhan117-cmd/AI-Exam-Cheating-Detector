/**
 * useExam — Manages the full exam lifecycle:
 * webcam capture, frame sending, browser events, fullscreen enforcement.
 */
import { useEffect, useRef, useCallback, useState } from 'react'
import { examService } from '../services/examService'
import { useExamContext } from '../context/ExamContext'

const FRAME_INTERVAL_MS = 1500 // Send frame every 1.5 seconds

export function useExam() {
  const { activeExam, updateDetectionResult, addAlert, cheatingScore } = useExamContext()
  const intervalRef = useRef(null)
  const webcamRef = useRef(null)
  const audioLevelRef = useRef(0)
  const [audioLevel, setAudioLevel] = useState(0)
  const analyserRef = useRef(null)

  // ── Microphone Audio Level ───────────────────────────────────────────────
  const startAudioMonitor = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      analyserRef.current = analyser

      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      const measure = () => {
        analyser.getByteFrequencyData(dataArray)
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length
        const level = avg / 255
        audioLevelRef.current = level
        setAudioLevel(level)
        requestAnimationFrame(measure)
      }
      measure()
    } catch {
      // Microphone permission denied — continue without audio
    }
  }, [])

  // ── Frame Capture & Send ─────────────────────────────────────────────────
  const captureAndSendFrame = useCallback(async () => {
    if (!webcamRef.current || !activeExam?.id) return
    try {
      const imageSrc = webcamRef.current.getScreenshot()
      if (!imageSrc) return

      const result = await examService.sendFrame(
        activeExam.id,
        imageSrc,
        audioLevelRef.current
      )

      updateDetectionResult(result)

      if (result.warning_message) {
        addAlert(result.warning_message, 'warning')
      }

      return result
    } catch (err) {
      // Silently handle frame errors — don't interrupt exam
      console.warn('Frame send error:', err)
    }
  }, [activeExam, updateDetectionResult, addAlert])

  // ── Start Frame Loop ─────────────────────────────────────────────────────
  const startFrameLoop = useCallback(() => {
    if (intervalRef.current) return
    startAudioMonitor()
    intervalRef.current = setInterval(captureAndSendFrame, FRAME_INTERVAL_MS)
  }, [captureAndSendFrame, startAudioMonitor])

  const stopFrameLoop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  // ── Browser Event Handlers ───────────────────────────────────────────────
  const sendBrowserEvent = useCallback(async (eventType) => {
    if (!activeExam?.id) return
    try {
      const result = await examService.sendBrowserEvent(activeExam.id, eventType)
      if (result.warning) addAlert(result.warning, 'warning')
      return result
    } catch {
      // ignore
    }
  }, [activeExam, addAlert])

  // ── Fullscreen Enforcement ───────────────────────────────────────────────
  const requestFullscreen = useCallback(() => {
    const el = document.documentElement
    if (el.requestFullscreen) el.requestFullscreen()
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen()
  }, [])

  const exitFullscreen = useCallback(() => {
    if (document.exitFullscreen) document.exitFullscreen()
  }, [])

  // ── Visibility / Focus Events ────────────────────────────────────────────
  useEffect(() => {
    if (!activeExam) return

    const handleVisibilityChange = () => {
      if (document.hidden) {
        sendBrowserEvent('tab_switch')
        addAlert('⚠️ Tab switching detected!', 'warning')
      }
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        sendBrowserEvent('fullscreen_exit')
        addAlert('⚠️ Fullscreen exited! Please return to fullscreen.', 'warning')
      }
    }

    const handleBlur = () => {
      addAlert('⚠️ Focus lost! Keep the exam window active.', 'info')
    }

    // Disable right-click
    const preventContextMenu = (e) => e.preventDefault()
    // Disable keyboard shortcuts
    const preventShortcuts = (e) => {
      if (e.ctrlKey && ['c', 'v', 'a', 'x', 'p', 'u'].includes(e.key.toLowerCase())) {
        e.preventDefault()
      }
      if (['F12', 'F11', 'Escape'].includes(e.key)) e.preventDefault()
    }
    // Disable copy-paste via clipboard
    const preventCopy = (e) => e.preventDefault()

    document.addEventListener('visibilitychange', handleVisibilityChange)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    window.addEventListener('blur', handleBlur)
    document.addEventListener('contextmenu', preventContextMenu)
    document.addEventListener('keydown', preventShortcuts)
    document.addEventListener('copy', preventCopy)
    document.addEventListener('paste', preventCopy)
    document.addEventListener('cut', preventCopy)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('contextmenu', preventContextMenu)
      document.removeEventListener('keydown', preventShortcuts)
      document.removeEventListener('copy', preventCopy)
      document.removeEventListener('paste', preventCopy)
      document.removeEventListener('cut', preventCopy)
    }
  }, [activeExam, sendBrowserEvent, addAlert])

  return {
    webcamRef,
    audioLevel,
    startFrameLoop,
    stopFrameLoop,
    requestFullscreen,
    exitFullscreen,
    sendBrowserEvent,
  }
}
