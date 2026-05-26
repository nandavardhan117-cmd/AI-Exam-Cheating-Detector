/**
 * AIStatusIndicator — Live badges showing each AI module status.
 */
import { motion } from 'framer-motion'
import { Eye, Scan, Smartphone, Mic, Brain, User, TrendingUp } from 'lucide-react'
import { useExamContext } from '../../context/ExamContext'

const AI_MODULES = [
  { key: 'face',    label: 'Face',      icon: User,        desc: 'Face detection' },
  { key: 'eye',     label: 'Eyes',      icon: Eye,         desc: 'Gaze tracking' },
  { key: 'head',    label: 'Head',      icon: Scan,        desc: 'Head pose' },
  { key: 'phone',   label: 'Phone',     icon: Smartphone,  desc: 'Object detect' },
  { key: 'audio',   label: 'Audio',     icon: Mic,         desc: 'Sound analysis' },
  { key: 'emotion', label: 'Emotion',   icon: Brain,       desc: 'Emotion AI' },
]

const STATUS_CONFIG = {
  idle:    { bg: 'bg-slate-800/60',       border: 'border-slate-700/40',     dot: 'bg-slate-500',  text: 'text-slate-400', label: 'Idle' },
  ok:      { bg: 'bg-emerald-500/10',     border: 'border-emerald-500/25',   dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'OK' },
  warning: { bg: 'bg-amber-500/10',       border: 'border-amber-500/25',     dot: 'bg-amber-400',  text: 'text-amber-400', label: 'Alert' },
  error:   { bg: 'bg-red-500/10',         border: 'border-red-500/30',       dot: 'bg-red-400',    text: 'text-red-400',   label: 'Flagged' },
}

function ModuleCard({ module, status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.idle
  const Icon = module.icon

  return (
    <motion.div
      animate={status === 'error' ? { scale: [1, 1.03, 1] } : {}}
      transition={{ repeat: Infinity, duration: 1.2 }}
      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all duration-300 ${cfg.bg} ${cfg.border}`}
    >
      <Icon size={14} className={cfg.text} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-white leading-tight">{module.label}</p>
        <p className={`text-[10px] ${cfg.text} font-medium`}>{cfg.label}</p>
      </div>
      {/* Status dot */}
      <span className="relative flex w-2 h-2">
        {(status === 'ok' || status === 'warning' || status === 'error') && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cfg.dot} opacity-40`} />
        )}
        <span className={`relative inline-flex rounded-full w-2 h-2 ${cfg.dot}`} />
      </span>
    </motion.div>
  )
}

export default function AIStatusIndicator({ compact = false }) {
  const { aiStatus, detectionResult } = useExamContext()

  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {AI_MODULES.map(m => {
          const status = aiStatus[m.key] || 'idle'
          const cfg = STATUS_CONFIG[status]
          return (
            <span
              key={m.key}
              title={`${m.label}: ${cfg.label}`}
              className={`w-2 h-2 rounded-full ${cfg.dot}`}
            />
          )
        })}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <TrendingUp size={14} className="text-primary-400" />
          AI Modules
        </h3>
        <span className="text-xs text-slate-500">
          {Object.values(aiStatus).filter(s => s === 'ok').length}/{AI_MODULES.length} OK
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {AI_MODULES.map(module => (
          <ModuleCard
            key={module.key}
            module={module}
            status={aiStatus[module.key] || 'idle'}
          />
        ))}
      </div>

      {/* Detection info */}
      {detectionResult && (
        <div className="mt-3 pt-3 border-t border-white/5 space-y-2">
          <DetailRow label="Gaze" value={detectionResult.is_looking_away ? '👀 Away' : '✅ Forward'} />
          <DetailRow label="Emotion" value={detectionResult.emotion || 'neutral'} />
          <DetailRow label="Audio" value={`${Math.round((detectionResult.audio_level || 0) * 100)}%`} />
          {detectionResult.objects_detected?.length > 0 && (
            <DetailRow label="Objects" value={detectionResult.objects_detected.join(', ')} warn />
          )}
        </div>
      )}
    </div>
  )
}

function DetailRow({ label, value, warn = false }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={`text-xs font-medium capitalize ${warn ? 'text-red-400' : 'text-slate-300'}`}>
        {value}
      </span>
    </div>
  )
}
