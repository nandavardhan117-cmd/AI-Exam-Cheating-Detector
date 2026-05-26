/**
 * SuspicionMeter — Animated radial gauge for cheating score.
 */
import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { AlertTriangle, ShieldCheck, ShieldAlert } from 'lucide-react'
import { scoreToColor, scoreToVerdict } from '../../utils/helpers'

function CircularProgress({ score, size = 160, strokeWidth = 10 }) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const progress = 1 - (score / 100)
  const strokeDashoffset = circumference * progress
  const color = scoreToColor(score)

  return (
    <svg width={size} height={size} className="-rotate-90">
      {/* Background track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.05)"
        strokeWidth={strokeWidth}
      />
      {/* Progress arc */}
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{
          filter: `drop-shadow(0 0 6px ${color}80)`,
        }}
      />
    </svg>
  )
}

export default function SuspicionMeter({ score = 0, compact = false }) {
  const prevScore = useRef(0)
  const verdict = scoreToVerdict(score)
  const color = scoreToColor(score)

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className="relative w-10 h-10">
          <CircularProgress score={score} size={40} strokeWidth={4} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">{Math.round(score)}</span>
          </div>
        </div>
        <div>
          <p className="text-xs text-slate-400">Score</p>
          <p className="text-sm font-bold" style={{ color }}>{verdict.label}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Gauge */}
      <div className="relative">
        <CircularProgress score={score} size={160} strokeWidth={10} />
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={Math.round(score)}
            initial={{ scale: 1.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-4xl font-display font-bold text-white leading-none"
            style={{ color }}
          >
            {Math.round(score)}
          </motion.span>
          <span className="text-xs text-slate-500 mt-1">/ 100</span>
        </div>
      </div>

      {/* Verdict badge */}
      <motion.div
        animate={{ scale: score >= 85 ? [1, 1.05, 1] : 1 }}
        transition={{ repeat: score >= 85 ? Infinity : 0, duration: 1 }}
        className="flex items-center gap-2 px-4 py-2 rounded-xl border"
        style={{
          background: `${color}18`,
          borderColor: `${color}40`,
        }}
      >
        {score < 40
          ? <ShieldCheck size={16} style={{ color }} />
          : <ShieldAlert size={16} style={{ color }} />
        }
        <span className="text-sm font-semibold" style={{ color }}>
          {verdict.label}
        </span>
      </motion.div>

      {/* Score bar breakdown */}
      <div className="w-full space-y-1.5">
        <div className="flex justify-between text-xs text-slate-500">
          <span>Cheating Score</span>
          <span style={{ color }}>{Math.round(score)}%</span>
        </div>
        <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${scoreToColor(0)}, ${color})` }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-600">
          <span>Safe</span>
          <span>Critical</span>
        </div>
      </div>

      {score >= 85 && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30"
        >
          <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
          <p className="text-xs text-red-300">Auto-submit threshold reached!</p>
        </motion.div>
      )}
    </div>
  )
}
