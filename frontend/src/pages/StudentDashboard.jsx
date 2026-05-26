/**
 * StudentDashboard — Student home with exam history, start exam, profile.
 */
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  BookOpen, Play, Clock, CheckCircle, AlertTriangle,
  TrendingUp, Calendar, FileText, Plus, Shield, LogOut
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { examService } from '../services/examService'
import { useToast } from '../hooks/useToast'
import { ToastContainer } from '../components/ui/Toast'
import DashboardCard from '../components/dashboard/DashboardCard'
import { SkeletonCard } from '../components/ui/Skeleton'
import { scoreToColor, scoreToVerdict, formatDate, getInitials } from '../utils/helpers'
import { Modal } from '../components/ui/Modal'

function ExamCard({ exam, onViewReport }) {
  const verdict = scoreToVerdict(exam.cheating_score || 0)
  const color = scoreToColor(exam.cheating_score || 0)
  const statusIcon = exam.status === 'flagged'
    ? <AlertTriangle size={13} style={{ color: '#ef4444' }} />
    : <CheckCircle size={13} style={{ color: '#10b981' }} />

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5 hover:border-primary-500/25 transition-all cursor-pointer"
      onClick={() => onViewReport(exam)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {statusIcon}
          <span className="text-xs font-semibold capitalize" style={{ color: exam.status === 'flagged' ? '#ef4444' : '#10b981' }}>
            {exam.status}
          </span>
        </div>
        <span className="text-xs text-slate-600">{formatDate(exam.started_at)}</span>
      </div>
      <h3 className="text-sm font-semibold text-white mb-1 truncate">{exam.title}</h3>
      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-1.5">
          <Clock size={12} className="text-slate-500" />
          <span className="text-xs text-slate-500">{exam.duration_minutes} min</span>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: `${color}18`, color }}>
          {verdict.label} — {Math.round(exam.cheating_score || 0)}
        </span>
      </div>
    </motion.div>
  )
}

export default function StudentDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { toasts, toast, removeToast } = useToast()
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [startModal, setStartModal] = useState(false)
  const [reportModal, setReportModal] = useState(null)
  const [examForm, setExamForm] = useState({ title: 'Math Final Exam', duration: 60 })
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    loadExams()
  }, [])

  const loadExams = async () => {
    try {
      const data = await examService.getMyExams()
      setExams(data.exams || [])
    } catch { toast.error('Failed to load exams') }
    finally { setLoading(false) }
  }

  const handleStartExam = async () => {
    if (!examForm.title || !examForm.duration) return
    setStarting(true)
    try {
      const data = await examService.startExam(examForm.title, Number(examForm.duration))
      navigate(`/exam/${data.exam.id}`)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to start exam')
      setStarting(false)
    }
  }

  const stats = {
    total: exams.length,
    flagged: exams.filter(e => e.status === 'flagged').length,
    avgScore: exams.length ? Math.round(exams.reduce((a, e) => a + (e.cheating_score || 0), 0) / exams.length) : 0,
    completed: exams.filter(e => e.status === 'completed').length,
  }

  return (
    <div className="min-h-screen bg-dark-400">
      {/* Header */}
      <header className="glass border-b border-white/5 px-6 py-4 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center">
              <Shield size={18} className="text-white" />
            </div>
            <span className="font-display text-lg font-bold">
              <span className="gradient-text">Proctor</span><span className="text-white">AI</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/5">
              <div className="w-7 h-7 rounded-full bg-gradient-primary flex items-center justify-center text-xs font-bold text-white">
                {getInitials(user?.name)}
              </div>
              <span className="text-sm font-medium text-slate-300 hidden sm:block">{user?.name}</span>
            </div>
            <button onClick={logout} className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/5 transition-all">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 page-transition">
        {/* Welcome */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-white">
              Welcome back, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-slate-500 text-sm mt-1">Here's your exam monitoring overview</p>
          </div>
          <button
            onClick={() => setStartModal(true)}
            className="btn-primary flex items-center gap-2"
            id="start-exam-btn"
          >
            <Plus size={16} />
            Start New Exam
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <DashboardCard title="Total Exams" value={stats.total} icon={BookOpen} color="primary" />
          <DashboardCard title="Completed" value={stats.completed} icon={CheckCircle} color="emerald" />
          <DashboardCard title="Flagged" value={stats.flagged} icon={AlertTriangle} color="red" />
          <DashboardCard title="Avg Score" value={stats.avgScore} icon={TrendingUp} color="amber" subtitle="cheating score" />
        </div>

        {/* Exam History */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Calendar size={16} className="text-primary-400" />
              Exam History
            </h2>
            <span className="text-xs text-slate-500">{exams.length} exams</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => <SkeletonCard key={i} lines={3} />)}
            </div>
          ) : exams.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-primary-500/10 flex items-center justify-center mx-auto mb-4">
                <BookOpen size={28} className="text-primary-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">No exams yet</h3>
              <p className="text-slate-500 text-sm mb-5">Start your first exam to see it here</p>
              <button onClick={() => setStartModal(true)} className="btn-primary inline-flex items-center gap-2">
                <Play size={14} /> Start Exam
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {exams.map(exam => (
                <ExamCard key={exam.id} exam={exam} onViewReport={setReportModal} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Start Exam Modal */}
      <Modal isOpen={startModal} onClose={() => setStartModal(false)} title="Start New Exam">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Exam Title</label>
            <input
              type="text"
              value={examForm.title}
              onChange={e => setExamForm(f => ({ ...f, title: e.target.value }))}
              className="glass-input"
              placeholder="e.g. Math Final Exam"
              id="exam-title-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Duration (minutes)</label>
            <select
              value={examForm.duration}
              onChange={e => setExamForm(f => ({ ...f, duration: e.target.value }))}
              className="glass-input"
              id="exam-duration-select"
            >
              {[30, 45, 60, 90, 120, 180].map(d => (
                <option key={d} value={d} style={{ background: '#0d0d1a' }}>{d} minutes</option>
              ))}
            </select>
          </div>
          <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/20">
            <p className="text-xs text-amber-400 leading-relaxed">
              ⚠️ Fullscreen mode will be enforced. Webcam and microphone access required.
              Your session will be monitored by AI throughout the exam.
            </p>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setStartModal(false)} className="btn-ghost flex-1">Cancel</button>
            <button onClick={handleStartExam} disabled={starting} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {starting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Play size={14} />}
              {starting ? 'Starting...' : 'Start Exam'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Report Modal */}
      <Modal isOpen={!!reportModal} onClose={() => setReportModal(null)} title="Exam Report" size="lg">
        {reportModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="glass p-4">
                <p className="text-xs text-slate-500 mb-1">Exam</p>
                <p className="text-sm font-semibold text-white">{reportModal.title}</p>
              </div>
              <div className="glass p-4">
                <p className="text-xs text-slate-500 mb-1">Cheating Score</p>
                <p className="text-sm font-bold" style={{ color: scoreToColor(reportModal.cheating_score || 0) }}>
                  {Math.round(reportModal.cheating_score || 0)} / 100
                </p>
              </div>
              <div className="glass p-4">
                <p className="text-xs text-slate-500 mb-1">Status</p>
                <p className="text-sm font-semibold capitalize text-white">{reportModal.status}</p>
              </div>
              <div className="glass p-4">
                <p className="text-xs text-slate-500 mb-1">Violations</p>
                <p className="text-sm font-bold text-white">{reportModal.violations_count || 0}</p>
              </div>
            </div>
            <div className="text-xs text-slate-500 text-center pt-2">
              Full report available after exam is reviewed by administrator.
            </div>
          </div>
        )}
      </Modal>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
