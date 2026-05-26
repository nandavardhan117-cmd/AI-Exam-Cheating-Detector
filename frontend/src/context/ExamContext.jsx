/**
 * ExamContext — Manages active exam state including cheating score,
 * violations, and AI detection results.
 */
import { createContext, useContext, useState, useCallback, useRef } from 'react'

const ExamContext = createContext(null)

export function ExamProvider({ children }) {
  const [activeExam, setActiveExam] = useState(null)
  const [cheatingScore, setCheatingScore] = useState(0)
  const [violations, setViolations] = useState([])
  const [alerts, setAlerts] = useState([])
  const [aiStatus, setAiStatus] = useState({
    face: 'idle',       // idle | ok | warning | error
    eye: 'idle',
    head: 'idle',
    phone: 'idle',
    audio: 'idle',
    emotion: 'idle',
  })
  const [detectionResult, setDetectionResult] = useState(null)
  const [isExamActive, setIsExamActive] = useState(false)
  const alertIdRef = useRef(0)

  const startExam = useCallback((exam) => {
    setActiveExam(exam)
    setCheatingScore(0)
    setViolations([])
    setAlerts([])
    setIsExamActive(true)
  }, [])

  const endExam = useCallback(() => {
    setActiveExam(null)
    setIsExamActive(false)
    setCheatingScore(0)
  }, [])

  const updateDetectionResult = useCallback((result) => {
    setDetectionResult(result)
    setCheatingScore(result.cheating_score || 0)

    // Update AI status indicators
    setAiStatus({
      face: result.face_count === 0 ? 'error' : result.face_count > 1 ? 'warning' : 'ok',
      eye: result.is_looking_away ? 'warning' : 'ok',
      head: result.violations?.includes('head_turned') ? 'warning' : 'ok',
      phone: result.phone_detected ? 'error' : 'ok',
      audio: result.audio_level > 0.25 ? 'warning' : 'ok',
      emotion: result.violations?.includes('suspicious_emotion') ? 'warning' : 'ok',
    })

    // Add new violations to list
    if (result.violations?.length > 0) {
      const newViolations = result.violations.map(v => ({
        id: ++alertIdRef.current,
        type: v,
        timestamp: new Date().toISOString(),
        score: result.cheating_score,
      }))
      setViolations(prev => [...prev, ...newViolations].slice(-100))
    }
  }, [])

  const addAlert = useCallback((message, type = 'warning') => {
    const id = ++alertIdRef.current
    const alert = { id, message, type, timestamp: Date.now() }
    setAlerts(prev => [alert, ...prev].slice(0, 10))
    // Auto-dismiss after 8 seconds
    setTimeout(() => {
      setAlerts(prev => prev.filter(a => a.id !== id))
    }, 8000)
  }, [])

  const dismissAlert = useCallback((id) => {
    setAlerts(prev => prev.filter(a => a.id !== id))
  }, [])

  return (
    <ExamContext.Provider value={{
      activeExam, cheatingScore, violations, alerts,
      aiStatus, detectionResult, isExamActive,
      startExam, endExam, updateDetectionResult,
      addAlert, dismissAlert,
    }}>
      {children}
    </ExamContext.Provider>
  )
}

export function useExamContext() {
  const ctx = useContext(ExamContext)
  if (!ctx) throw new Error('useExamContext must be used within ExamProvider')
  return ctx
}
