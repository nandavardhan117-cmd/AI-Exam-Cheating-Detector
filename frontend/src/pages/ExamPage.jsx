/**
 * ExamPage — Fullscreen exam room with live AI detection, webcam, timer, auto-submit.
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Clock, Shield, Maximize, AlertTriangle, CheckCircle,
  Wifi, WifiOff, StopCircle, ChevronRight, Eye
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useExamContext } from '../context/ExamContext'
import { useExam } from '../hooks/useExam'
import { useToast } from '../hooks/useToast'
import { examService } from '../services/examService'
import WebcamMonitor from '../components/exam/WebcamMonitor'
import SuspicionMeter from '../components/exam/SuspicionMeter'
import AIStatusIndicator from '../components/exam/AIStatusIndicator'
import LiveAlertsPanel from '../components/exam/LiveAlertsPanel'
import ViolationTimeline from '../components/exam/ViolationTimeline'
import { ToastContainer } from '../components/ui/Toast'
import { formatDuration } from '../utils/helpers'

const AUTO_SUBMIT_SCORE = 85

export default function ExamPage() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { startExam, endExam, cheatingScore, addAlert } = useExamContext()
  const { webcamRef, audioLevel, startFrameLoop, stopFrameLoop, requestFullscreen } = useExam()
  const { toasts, toast, removeToast } = useToast()

  const [exam, setExam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [timeLeft, setTimeLeft] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [wsConnected, setWsConnected] = useState(false)
  const [showEndConfirm, setShowEndConfirm] = useState(false)
  const [camPermission, setCamPermission] = useState('pending') // pending | granted | denied
  const [examStartTime, setExamStartTime] = useState(null)

  const timerRef = useRef(null)
  const autoSubmitRef = useRef(false)

  // ── Load Exam ─────────────────────────────────────────────────────────────
  useEffect(() => {
    loadExam()
    return () => {
      stopFrameLoop()
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [examId])

  const loadExam = async () => {
    try {
      const data = await examService.getActiveExam()
      if (!data.exam || data.exam.id !== examId) {
        navigate('/dashboard')
        return
      }
      setExam(data.exam)
      startExam(data.exam)
      setExamStartTime(data.exam.started_at)
      setTimeLeft(data.exam.duration_minutes * 60)
      setCamPermission('granted')
    } catch {
      navigate('/dashboard')
    } finally {
      setLoading(false)
    }
  }

  // ── Request fullscreen on mount ────────────────────────────────────────────
  useEffect(() => {
    if (exam && !loading) {
      setTimeout(() => requestFullscreen(), 500)
    }
  }, [exam, loading])

  // ── Countdown timer ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!exam || submitted) return
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          handleAutoSubmit('time_expired')
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [exam, submitted])

  // ── Start frame loop once webcam ready ────────────────────────────────────
  useEffect(() => {
    if (exam && camPermission === 'granted') {
      setTimeout(() => startFrameLoop(), 2000) // 2s delay for webcam init
    }
  }, [exam, camPermission])

  // ── Auto-submit on high score ─────────────────────────────────────────────
  useEffect(() => {
    if (cheatingScore >= AUTO_SUBMIT_SCORE && !autoSubmitRef.current && !submitted) {
      autoSubmitRef.current = true
      toast.error('🚨 Cheating score exceeded threshold! Exam auto-submitted.')
      setTimeout(() => handleAutoSubmit('auto_submitted'), 2000)
    }
  }, [cheatingScore])

  const handleAutoSubmit = useCallback(async (reason = 'auto_submitted') => {
    if (isSubmitting || submitted) return
    setIsSubmitting(true)
    stopFrameLoop()
    try {
      await examService.endExam(examId, reason)
      endExam()
      setSubmitted(true)
    } catch {
      // Force end regardless
      setSubmitted(true)
    }
  }, [examId, isSubmitting, submitted, stopFrameLoop, endExam])

  const handleManualSubmit = useCallback(async () => {
    setShowEndConfirm(false)
    await handleAutoSubmit('completed')
  }, [handleAutoSubmit])

  const timerPercent = exam ? (timeLeft / (exam.duration_minutes * 60)) * 100 : 100
  const timerColor = timerPercent > 50 ? '#10b981' : timerPercent > 20 ? '#f59e0b' : '#ef4444'

  // ── Submitted state ────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-dark-400 flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <div className="w-20 h-20 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-emerald-400" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white mb-3">Exam Submitted</h1>
          <p className="text-slate-400 mb-2">Your exam has been recorded and submitted successfully.</p>
          <p className="text-sm text-slate-500 mb-8">The AI analysis report will be available shortly.</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary px-8 py-3">
            Back to Dashboard
          </button>
        </motion.div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-400 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
          <p className="text-slate-400">Loading exam...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="exam-fullscreen bg-dark-400 flex flex-col overflow-hidden select-none">
      {/* ── Top Bar ── */}
      <div className="glass border-b border-white/5 px-4 py-3 flex items-center justify-between flex-shrink-0 z-50">
        {/* Exam info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center flex-shrink-0">
            <Shield size={15} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{exam?.title}</p>
            <p className="text-xs text-slate-500">{user?.name}</p>
          </div>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl glass border border-white/10">
          <Clock size={14} style={{ color: timerColor }} />
          <span className="font-mono text-base font-bold" style={{ color: timerColor }}>
            {formatDuration(timeLeft)}
          </span>
          {/* Timer bar */}
          <div className="w-16 h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full transition-all"
              style={{ width: `${timerPercent}%`, background: timerColor }}
            />
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Connection indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5">
            <Wifi size={12} className="text-emerald-400" />
            <span className="text-xs text-slate-400 hidden sm:block">Live</span>
          </div>
          {/* Score badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5">
            <Eye size={12} className="text-primary-400" />
            <span className="text-xs font-bold" style={{ color: cheatingScore >= 60 ? '#ef4444' : '#6366f1' }}>
              {Math.round(cheatingScore)}
            </span>
          </div>
          {/* End exam */}
          <button
            onClick={() => setShowEndConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 text-xs font-semibold transition-all"
            id="end-exam-btn"
          >
            <StopCircle size={13} />
            <span className="hidden sm:block">End Exam</span>
          </button>
        </div>
      </div>

      {/* ── Main Area ── */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] overflow-hidden">
        {/* Left: Exam content area */}
        <div className="flex flex-col p-4 overflow-hidden">
          {/* Webcam */}
          <WebcamMonitor
            webcamRef={webcamRef}
            className="w-full max-h-[280px] lg:max-h-[360px] flex-shrink-0"
          />

          {/* Exam content placeholder */}
          <div className="flex-1 glass-card p-5 mt-4 overflow-y-auto">
            <div className="flex items-center gap-2 mb-4">
              <Shield size={16} className="text-primary-400" />
              <h2 className="text-sm font-semibold text-white">Exam in Progress</h2>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed">
              Your exam content will appear here. AI monitoring is active throughout the session.
              Keep your eyes on the screen and ensure only you are visible in the camera.
            </p>
            <div className="mt-6 space-y-3">
              {['Stay focused on your screen', 'Do not use other devices', 'No communication allowed', 'Face must remain visible'].map((rule, i) => (
                <div key={i} className="flex items-center gap-2.5 text-sm text-slate-400">
                  <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />
                  {rule}
                </div>
              ))}
            </div>

            {/* Audio level indicator */}
            <div className="mt-6 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-slate-500">Microphone Level</span>
                <span className="text-xs text-slate-500">{Math.round(audioLevel * 100)}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    width: `${audioLevel * 100}%`,
                    background: audioLevel > 0.5 ? '#ef4444' : audioLevel > 0.25 ? '#f59e0b' : '#10b981',
                  }}
                  animate={{ width: `${audioLevel * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: AI monitoring panel */}
        <div className="border-l border-white/5 flex flex-col overflow-hidden bg-dark-300/50">
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* Suspicion meter */}
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Shield size={14} className="text-primary-400" />
                Suspicion Score
              </h3>
              <SuspicionMeter score={cheatingScore} />
            </div>

            {/* AI Status */}
            <div className="glass-card p-5">
              <AIStatusIndicator />
            </div>

            {/* Live Alerts */}
            <div className="glass-card p-5">
              <LiveAlertsPanel maxHeight={180} />
            </div>

            {/* Timeline */}
            <div className="glass-card p-5">
              <ViolationTimeline examStartTime={examStartTime} maxItems={30} />
            </div>
          </div>
        </div>
      </div>

      {/* ── End Exam Confirm ── */}
      <AnimatePresence>
        {showEndConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100]"
              onClick={() => setShowEndConfirm(false)}
            />
            <div className="fixed inset-0 flex items-center justify-center z-[101] p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="glass-card p-6 max-w-sm w-full"
              >
                <h3 className="text-lg font-bold text-white mb-2">End exam?</h3>
                <p className="text-slate-400 text-sm mb-5">
                  Are you sure you want to submit and end this exam? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button onClick={() => setShowEndConfirm(false)} className="btn-ghost flex-1">
                    Continue
                  </button>
                  <button onClick={handleManualSubmit} className="btn-danger flex-1">
                    Submit Exam
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
