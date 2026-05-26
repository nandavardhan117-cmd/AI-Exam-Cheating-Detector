/**
 * ReportModal — Detailed exam report viewer with violation breakdown,
 * score history chart, and AI summary.
 */
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  X, Shield, AlertTriangle, CheckCircle, Clock,
  Download, User, BarChart3
} from 'lucide-react'
import { AreaChartComponent } from './AnalyticsChart'
import { scoreToColor, scoreToVerdict, formatDate, formatDuration, getViolationColor } from '../../utils/helpers'
import { VIOLATION_LABELS } from '../../utils/constants'

function ScoreGauge({ score }) {
  const color = scoreToColor(score)
  const { label } = scoreToVerdict(score)
  return (
    <div className="flex items-center gap-4">
      <div className="relative w-20 h-20 flex-shrink-0">
        <svg viewBox="0 0 80 80" className="-rotate-90 w-20 h-20">
          <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
          <motion.circle
            cx="40" cy="40" r="32" fill="none"
            stroke={color} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={201}
            initial={{ strokeDashoffset: 201 }}
            animate={{ strokeDashoffset: 201 - (score / 100) * 201 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 4px ${color}60)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-display font-bold" style={{ color }}>{Math.round(score)}</span>
        </div>
      </div>
      <div>
        <p className="text-2xl font-display font-bold" style={{ color }}>{label}</p>
        <p className="text-sm text-slate-500">Final cheating score</p>
      </div>
    </div>
  )
}

export default function ReportModal({ report, isOpen, onClose }) {
  if (!isOpen || !report) return null

  const violationBreakdown = Object.entries(report.violations_breakdown || {})
    .map(([type, count]) => ({ type, count, color: getViolationColor(type) }))
    .sort((a, b) => b.count - a.count)

  const scoreHistory = report.score_history?.map((s, i) => ({
    time: formatDuration(i * 30),
    score: Math.round(s),
  })) || []

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92 }}
        className="relative w-full max-w-3xl glass-card overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <Shield size={18} className="text-primary-400" />
            <h2 className="text-base font-semibold text-white">Exam Report</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all border border-white/10"
            >
              <Download size={12} />
              Export
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          {/* Student + Score */}
          <div className="flex flex-col sm:flex-row gap-5">
            {/* Student info */}
            <div className="glass p-4 rounded-xl flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white">
                  {report.student_name?.[0] || 'S'}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{report.student_name}</p>
                  <p className="text-xs text-slate-500">{report.student_email || 'Student'}</p>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Exam</span><span className="text-slate-300 font-medium">{report.exam_title}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Date</span><span className="text-slate-300">{formatDate(report.started_at)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Duration</span><span className="text-slate-300">{report.duration_minutes} min</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Violations</span><span className="text-slate-300 font-bold">{report.total_violations || 0}</span></div>
              </div>
            </div>

            {/* Score gauge */}
            <div className="glass p-5 rounded-xl flex-1 flex flex-col justify-center">
              <ScoreGauge score={report.final_score || report.cheating_score || 0} />
              <div className="mt-3 w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: scoreToColor(report.final_score || 0) }}
                  initial={{ width: 0 }}
                  animate={{ width: `${report.final_score || 0}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
            </div>
          </div>

          {/* AI Summary */}
          {report.ai_summary && (
            <div className="glass p-4 rounded-xl border border-primary-500/15">
              <p className="text-xs font-semibold text-primary-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Shield size={11} /> AI Summary
              </p>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{report.ai_summary}</p>
            </div>
          )}

          {/* Score over time */}
          {scoreHistory.length > 0 && (
            <div className="glass p-4 rounded-xl">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <BarChart3 size={11} /> Score Timeline
              </p>
              <AreaChartComponent
                data={scoreHistory}
                xKey="time"
                areas={[{ key: 'score', label: 'Cheating Score', color: '#ef4444' }]}
                height={160}
              />
            </div>
          )}

          {/* Violation breakdown */}
          {violationBreakdown.length > 0 && (
            <div className="glass p-4 rounded-xl">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <AlertTriangle size={11} /> Violation Breakdown
              </p>
              <div className="space-y-2.5">
                {violationBreakdown.map(({ type, count, color }) => (
                  <div key={type}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">{VIOLATION_LABELS[type] || type}</span>
                      <span className="font-semibold" style={{ color }}>{count}×</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min((count / (report.total_violations || 1)) * 100, 100)}%` }}
                        transition={{ duration: 0.6, delay: 0.1 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
