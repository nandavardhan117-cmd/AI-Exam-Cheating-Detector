/**
 * ViolationTimeline — Chronological event log of all violations during exam.
 */
import { motion } from 'framer-motion'
import { Clock, AlertTriangle, Smartphone, Users, Eye, Mic, Monitor, CornerDownRight } from 'lucide-react'
import { useExamContext } from '../../context/ExamContext'
import { VIOLATION_LABELS } from '../../utils/constants'
import { getViolationColor, formatDuration } from '../../utils/helpers'

const VIOLATION_ICONS = {
  no_face:           Eye,
  multiple_faces:    Users,
  looking_away:      Eye,
  phone_detected:    Smartphone,
  tab_switch:        Monitor,
  fullscreen_exit:   Monitor,
  talking_detected:  Mic,
  suspicious_emotion: AlertTriangle,
  head_turned:       CornerDownRight,
}

function TimelineItem({ violation, index, examStartTime }) {
  const Icon = VIOLATION_ICONS[violation.type] || AlertTriangle
  const color = getViolationColor(violation.type)
  const label = VIOLATION_LABELS[violation.type] || violation.type

  const elapsed = examStartTime
    ? Math.max(0, Math.floor((new Date(violation.timestamp) - new Date(examStartTime)) / 1000))
    : index * 30

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      className="flex gap-3 group"
    >
      {/* Timeline track */}
      <div className="flex flex-col items-center">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border"
          style={{ background: `${color}18`, borderColor: `${color}40` }}
        >
          <Icon size={13} style={{ color }} />
        </div>
        <div className="w-px flex-1 bg-white/5 mt-1" />
      </div>

      {/* Content */}
      <div className="pb-4 flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">{label}</p>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
              <Clock size={10} />
              {formatDuration(elapsed)} into exam
            </p>
          </div>
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
            style={{ background: `${color}18`, color }}
          >
            +{violation.score?.toFixed(0) ?? '—'}
          </span>
        </div>
      </div>
    </motion.div>
  )
}

export default function ViolationTimeline({ examStartTime, maxItems = 50 }) {
  const { violations } = useExamContext()
  const displayed = violations.slice(-maxItems).reverse()

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Clock size={14} className="text-primary-400" />
          Violation Timeline
        </h3>
        <span className="text-xs text-slate-500">{violations.length} events</span>
      </div>

      <div className="overflow-y-auto" style={{ maxHeight: 320 }}>
        {displayed.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-2">
              <Clock size={18} className="text-emerald-500" />
            </div>
            <p className="text-xs text-slate-500">No violations recorded yet</p>
          </div>
        ) : (
          displayed.map((v, i) => (
            <TimelineItem
              key={v.id || i}
              violation={v}
              index={i}
              examStartTime={examStartTime}
            />
          ))
        )}
      </div>
    </div>
  )
}
