/**
 * DashboardCard — Glassmorphism stat card with icon, value and trend.
 */
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export default function DashboardCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'primary',
  trend = null,       // { value: number, label: string }
  gradient = false,
  className = '',
  onClick,
}) {
  const colorMap = {
    primary: { bg: 'rgba(99,102,241,0.12)', border: 'rgba(99,102,241,0.2)', icon: '#6366f1', glow: 'rgba(99,102,241,0.2)' },
    emerald: { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.2)', icon: '#10b981', glow: 'rgba(16,185,129,0.2)' },
    amber:   { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.2)', icon: '#f59e0b', glow: 'rgba(245,158,11,0.2)' },
    red:     { bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.2)',  icon: '#ef4444', glow: 'rgba(239,68,68,0.2)'  },
    purple:  { bg: 'rgba(139,92,246,0.12)', border: 'rgba(139,92,246,0.2)', icon: '#8b5cf6', glow: 'rgba(139,92,246,0.2)' },
    cyan:    { bg: 'rgba(6,182,212,0.12)',  border: 'rgba(6,182,212,0.2)',  icon: '#06b6d4', glow: 'rgba(6,182,212,0.2)'  },
  }
  const c = colorMap[color] || colorMap.primary

  const TrendIcon = trend?.value > 0 ? TrendingUp : trend?.value < 0 ? TrendingDown : Minus
  const trendColor = trend?.value > 0 ? '#10b981' : trend?.value < 0 ? '#ef4444' : '#64748b'

  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      onClick={onClick}
      className={`glass-card p-5 relative overflow-hidden ${onClick ? 'cursor-pointer' : ''} ${className}`}
      style={{ borderColor: c.border }}
    >
      {/* Background glow blob */}
      <div
        className="absolute -top-6 -right-6 w-24 h-24 rounded-full blur-2xl opacity-20 pointer-events-none"
        style={{ background: c.glow }}
      />

      <div className="relative z-10">
        {/* Header row */}
        <div className="flex items-start justify-between mb-4">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: c.bg, boxShadow: `0 0 12px ${c.glow}` }}
          >
            {Icon && <Icon size={18} style={{ color: c.icon }} />}
          </div>
          {trend && (
            <div className="flex items-center gap-1" style={{ color: trendColor }}>
              <TrendIcon size={14} />
              <span className="text-xs font-semibold">{Math.abs(trend.value)}%</span>
            </div>
          )}
        </div>

        {/* Value */}
        <motion.div
          key={String(value)}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl font-display font-bold text-white mb-1"
        >
          {value}
        </motion.div>

        {/* Title & subtitle */}
        <p className="text-sm font-medium text-slate-400">{title}</p>
        {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
        {trend?.label && (
          <p className="text-xs mt-2" style={{ color: trendColor }}>
            {trend.label}
          </p>
        )}
      </div>
    </motion.div>
  )
}
