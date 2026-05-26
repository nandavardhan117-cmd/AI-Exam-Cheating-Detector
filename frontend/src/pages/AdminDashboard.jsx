/**
 * AdminDashboard — Live monitoring, analytics charts, student reports, alerts.
 */
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield, Users, BarChart3, AlertTriangle, CheckCircle,
  RefreshCw, Bell, Activity, TrendingUp, BookOpen,
  Download, LogOut, Eye
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'
import { useWebSocket } from '../hooks/useWebSocket'
import api from '../services/api'
import DashboardCard from '../components/dashboard/DashboardCard'
import StudentTable from '../components/dashboard/StudentTable'
import { ChartCard, AreaChartComponent, BarChartComponent, PieChartComponent } from '../components/dashboard/AnalyticsChart'
import { ToastContainer } from '../components/ui/Toast'
import { Modal } from '../components/ui/Modal'
import { SkeletonCard, SkeletonTable } from '../components/ui/Skeleton'
import { scoreToColor, scoreToVerdict, formatDate } from '../utils/helpers'

const VIOLATION_COLORS = {
  phone_detected: '#ef4444', multiple_faces: '#f97316', tab_switch: '#f59e0b',
  no_face: '#eab308', looking_away: '#6366f1', talking_detected: '#8b5cf6',
  fullscreen_exit: '#06b6d4', suspicious_emotion: '#ec4899', head_turned: '#10b981',
}

const NAV_TABS = [
  { id: 'overview',  label: 'Overview',  icon: BarChart3 },
  { id: 'live',      label: 'Live',      icon: Activity  },
  { id: 'students',  label: 'Students',  icon: Users     },
  { id: 'reports',   label: 'Reports',   icon: BookOpen  },
]

export default function AdminDashboard() {
  const { user, logout } = useAuth()
  const { toasts, toast, removeToast } = useToast()
  const [activeTab, setActiveTab] = useState('overview')
  const [analytics, setAnalytics] = useState(null)
  const [liveStudents, setLiveStudents] = useState([])
  const [students, setStudents] = useState([])
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedReport, setSelectedReport] = useState(null)
  const [liveAlerts, setLiveAlerts] = useState([])
  const [alertCount, setAlertCount] = useState(0)

  // ── WebSocket for live admin monitoring ────────────────────────────────────
  useWebSocket({
    role: 'admin',
    enabled: true,
    onMessage: (msg) => {
      if (msg.type === 'violation_alert') {
        const alert = {
          id: Date.now(),
          student: msg.student_name,
          score: msg.cheating_score,
          violations: msg.violations,
          time: new Date().toLocaleTimeString(),
        }
        setLiveAlerts(prev => [alert, ...prev].slice(0, 20))
        setAlertCount(c => c + 1)
        toast.warning(`🚨 ${msg.student_name}: ${msg.violations?.[0]?.replace('_', ' ')}`)

        // Update live student score
        setLiveStudents(prev =>
          prev.map(s => s.exam_id === msg.exam_id ? { ...s, cheating_score: msg.cheating_score } : s)
        )
      }
    },
  })

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [analyticsRes, liveRes, studentsRes, reportsRes] = await Promise.all([
        api.get('/analytics'),
        api.get('/students/live'),
        api.get('/students'),
        api.get('/reports'),
      ])
      setAnalytics(analyticsRes.data)
      setLiveStudents(liveRes.data.students || [])
      setStudents(studentsRes.data.students || [])
      setReports(reportsRes.data.reports || [])
    } catch { toast.error('Failed to load dashboard data') }
    finally { setLoading(false) }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadAll()
    setRefreshing(false)
    toast.success('Dashboard refreshed')
  }

  // ── Build chart data ────────────────────────────────────────────────────────
  const examsOverTime = analytics?.exams_over_time?.map(d => ({
    date: d._id?.slice(5) || d.date,
    exams: d.count,
    flagged: d.flagged,
  })) || []

  const violationsPie = Object.entries(analytics?.violations_by_type || {})
    .slice(0, 6)
    .map(([name, value]) => ({
      name: name.replace(/_/g, ' '),
      value,
      color: VIOLATION_COLORS[name] || '#6366f1',
    }))

  const topViolationsBars = analytics?.top_violations?.map(v => ({
    name: v.type.replace(/_/g, ' '),
    count: v.count,
  })) || []

  const summary = analytics?.summary || {}

  return (
    <div className="min-h-screen bg-dark-400">
      {/* Header */}
      <header className="glass border-b border-white/5 px-6 py-3.5 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center">
              <Shield size={17} className="text-white" />
            </div>
            <div>
              <span className="font-display text-lg font-bold">
                <span className="gradient-text">Proctor</span><span className="text-white">AI</span>
              </span>
              <span className="ml-2 text-xs text-slate-500">Admin</span>
            </div>
          </div>

          {/* Nav tabs */}
          <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-white/5">
            {NAV_TABS.map(tab => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-primary-500 text-white shadow-glow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon size={14} />
                  {tab.label}
                  {tab.id === 'live' && liveStudents.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                      {liveStudents.length}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right */}
          <div className="flex items-center gap-2">
            {alertCount > 0 && (
              <div className="relative">
                <button className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">
                  <Bell size={15} />
                </button>
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                  {Math.min(alertCount, 9)}
                </span>
              </div>
            )}
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button onClick={logout} className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/5 transition-all">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 page-transition">

        {/* ── OVERVIEW TAB ─────────────────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {loading ? (
                [1, 2, 3, 4].map(i => <SkeletonCard key={i} lines={2} />)
              ) : (
                <>
                  <DashboardCard title="Total Students"  value={summary.total_students || 0}   icon={Users}         color="primary" />
                  <DashboardCard title="Total Exams"     value={summary.total_exams || 0}       icon={BookOpen}      color="cyan"    />
                  <DashboardCard title="Flagged Exams"   value={summary.flagged_exams || 0}     icon={AlertTriangle} color="red"
                    trend={summary.total_exams ? { value: Math.round((summary.flagged_exams/summary.total_exams)*100), label: 'flag rate' } : null}
                  />
                  <DashboardCard title="Active Now"      value={summary.active_exams || 0}      icon={Activity}      color="emerald"
                    subtitle="live sessions"
                  />
                </>
              )}
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <ChartCard title="Exams Over Last 7 Days" subtitle="Daily exam count vs flagged">
                  <AreaChartComponent
                    data={examsOverTime}
                    xKey="date"
                    areas={[
                      { key: 'exams', label: 'Total Exams', color: '#6366f1' },
                      { key: 'flagged', label: 'Flagged', color: '#ef4444' },
                    ]}
                  />
                </ChartCard>
              </div>
              <ChartCard title="Violations by Type" subtitle="Distribution breakdown">
                {violationsPie.length > 0
                  ? <PieChartComponent data={violationsPie} />
                  : <div className="h-[220px] flex items-center justify-center text-slate-600 text-sm">No data yet</div>
                }
              </ChartCard>
            </div>

            {/* Top violations bar + recent flagged */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <ChartCard title="Top Violation Types" subtitle="Most frequent detections">
                <BarChartComponent
                  data={topViolationsBars}
                  xKey="name"
                  bars={[{ key: 'count', label: 'Count', color: '#6366f1' }]}
                />
              </ChartCard>

              <div className="glass-card p-5">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <AlertTriangle size={14} className="text-red-400" />
                  Recent Flagged Sessions
                </h3>
                <div className="space-y-3">
                  {loading ? (
                    [1, 2, 3].map(i => <div key={i} className="skeleton h-12 rounded-xl" />)
                  ) : analytics?.recent_flagged?.length === 0 ? (
                    <div className="text-center py-6 text-slate-600 text-sm">No flagged sessions</div>
                  ) : (
                    analytics?.recent_flagged?.map((s, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/3 border border-white/5"
                      >
                        <div>
                          <p className="text-sm font-medium text-white">{s.student_name}</p>
                          <p className="text-xs text-slate-500">{s.exam_title}</p>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                          style={{ background: `${scoreToColor(s.final_score)}18`, color: scoreToColor(s.final_score) }}>
                          {Math.round(s.final_score)}
                        </span>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── LIVE TAB ──────────────────────────────────────────────────────── */}
        {activeTab === 'live' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Live students */}
            <div className="lg:col-span-2 glass-card p-5">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Activity size={16} className="text-emerald-400" />
                  Live Students
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                    {liveStudents.length}
                  </span>
                </h2>
                <button onClick={handleRefresh} className="text-xs text-slate-500 hover:text-white transition-colors flex items-center gap-1">
                  <RefreshCw size={11} className={refreshing ? 'animate-spin' : ''} /> Refresh
                </button>
              </div>
              {liveStudents.length === 0 ? (
                <div className="text-center py-12">
                  <Activity size={32} className="text-slate-700 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">No active exam sessions</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {liveStudents.map((s, i) => {
                    const color = scoreToColor(s.cheating_score || 0)
                    return (
                      <motion.div
                        key={s.student_id || i}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center gap-4 px-4 py-3.5 rounded-xl bg-white/3 border border-white/5 hover:border-primary-500/20 transition-all"
                      >
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white">
                            {s.student_name?.[0] || 'S'}
                          </div>
                          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-dark-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{s.student_name}</p>
                          <p className="text-xs text-slate-500 truncate">{s.exam_title}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-xs text-slate-500">Score</p>
                            <p className="text-sm font-bold" style={{ color }}>
                              {Math.round(s.cheating_score || 0)}
                            </p>
                          </div>
                          {/* Score bar */}
                          <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${s.cheating_score || 0}%`, background: color }} />
                          </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Live alerts feed */}
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Bell size={14} className="text-amber-400" />
                Live Alerts
                {liveAlerts.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                    {liveAlerts.length}
                  </span>
                )}
              </h3>
              <div className="space-y-2 overflow-y-auto" style={{ maxHeight: 500 }}>
                <AnimatePresence>
                  {liveAlerts.length === 0 ? (
                    <div className="text-center py-8 text-slate-600 text-sm">
                      Waiting for violations...
                    </div>
                  ) : (
                    liveAlerts.map(alert => (
                      <motion.div
                        key={alert.id}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="p-3 rounded-xl bg-red-500/8 border border-red-500/20"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs font-semibold text-white">{alert.student}</p>
                          <span className="text-[10px] text-slate-500">{alert.time}</span>
                        </div>
                        <p className="text-xs text-red-400">
                          {alert.violations?.map(v => v.replace(/_/g, ' ')).join(', ')}
                        </p>
                        <div className="mt-1.5 w-full h-1 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-red-500/60" style={{ width: `${alert.score}%` }} />
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}

        {/* ── STUDENTS TAB ───────────────────────────────────────────────────── */}
        {activeTab === 'students' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-white">All Students</h2>
              <span className="text-xs text-slate-500">{students.length} registered</span>
            </div>
            {loading
              ? <SkeletonTable rows={5} cols={5} />
              : <StudentTable
                  students={students}
                  onViewReport={setSelectedReport}
                  loading={loading}
                />
            }
          </div>
        )}

        {/* ── REPORTS TAB ───────────────────────────────────────────────────── */}
        {activeTab === 'reports' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-white">All Reports</h2>
              <span className="text-xs text-slate-500">{reports.length} reports</span>
            </div>
            {loading ? <SkeletonTable rows={5} cols={5} /> : (
              <div className="glass-card overflow-hidden">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th><th>Exam</th><th>Score</th><th>Verdict</th><th>Date</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-8 text-slate-500">No reports yet</td></tr>
                    ) : reports.map((r, i) => {
                      const { label, color } = scoreToVerdict(r.final_score || 0)
                      return (
                        <tr key={r.id || i}>
                          <td className="font-medium text-white">{r.student_name}</td>
                          <td className="text-slate-400 max-w-[160px] truncate">{r.exam_title}</td>
                          <td>
                            <span className="font-bold" style={{ color: scoreToColor(r.final_score) }}>
                              {Math.round(r.final_score || 0)}
                            </span>
                          </td>
                          <td>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: `${color}18`, color }}>
                              {label}
                            </span>
                          </td>
                          <td className="text-xs text-slate-500">{formatDate(r.created_at)}</td>
                          <td>
                            <button
                              onClick={() => setSelectedReport(r)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-primary-400 hover:bg-primary-500/10 border border-primary-500/20 transition-all"
                            >
                              <Eye size={11} /> View
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Report Detail Modal */}
      <Modal isOpen={!!selectedReport} onClose={() => setSelectedReport(null)} title="Exam Report" size="lg">
        {selectedReport && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Student', value: selectedReport.student_name },
                { label: 'Exam', value: selectedReport.exam_title || selectedReport.title },
                { label: 'Final Score', value: `${Math.round(selectedReport.final_score || selectedReport.cheating_score || 0)} / 100` },
                { label: 'Verdict', value: scoreToVerdict(selectedReport.final_score || selectedReport.cheating_score || 0).label },
              ].map(item => (
                <div key={item.label} className="glass p-4 rounded-xl">
                  <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                  <p className="text-sm font-semibold text-white">{item.value}</p>
                </div>
              ))}
            </div>
            {selectedReport.ai_summary && (
              <div className="glass p-4 rounded-xl">
                <p className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">AI Summary</p>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{selectedReport.ai_summary}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
