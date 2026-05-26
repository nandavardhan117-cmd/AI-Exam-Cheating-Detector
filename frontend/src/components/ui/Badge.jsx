/**
 * Badge component — colored status indicators.
 */
export function Badge({ children, variant = 'default', size = 'sm', className = '' }) {
  const variants = {
    default: 'bg-slate-700/50 text-slate-300 border-slate-600/30',
    primary: 'bg-primary-500/15 text-primary-300 border-primary-500/25',
    success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    warning: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    danger: 'bg-red-500/15 text-red-400 border-red-500/25',
    purple: 'bg-purple-500/15 text-purple-400 border-purple-500/25',
    cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
  }
  const sizes = {
    xs: 'px-2 py-0.5 text-xs',
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
  }
  return (
    <span className={`
      inline-flex items-center gap-1.5 font-semibold rounded-full border
      ${variants[variant] || variants.default}
      ${sizes[size] || sizes.sm}
      ${className}
    `}>
      {children}
    </span>
  )
}

/**
 * Dot indicator with optional pulse animation.
 */
export function StatusDot({ color = 'green', pulse = false, size = 'sm' }) {
  const colors = {
    green: 'bg-emerald-400',
    red: 'bg-red-400',
    yellow: 'bg-amber-400',
    blue: 'bg-blue-400',
    purple: 'bg-purple-400',
    gray: 'bg-slate-500',
  }
  const sizes = { sm: 'w-2 h-2', md: 'w-2.5 h-2.5', lg: 'w-3 h-3' }
  return (
    <span className="relative flex">
      {pulse && (
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-50 ${colors[color]}`} />
      )}
      <span className={`relative inline-flex rounded-full ${colors[color]} ${sizes[size]}`} />
    </span>
  )
}
