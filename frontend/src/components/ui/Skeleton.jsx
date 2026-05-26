/**
 * Skeleton loading placeholder component.
 */
export function Skeleton({ className = '', width, height, rounded = 'md' }) {
  const roundedMap = { sm: 'rounded', md: 'rounded-lg', lg: 'rounded-xl', full: 'rounded-full' }
  return (
    <div
      className={`skeleton ${roundedMap[rounded]} ${className}`}
      style={{ width, height }}
    />
  )
}

export function SkeletonCard({ lines = 3, showAvatar = false }) {
  return (
    <div className="glass-card p-5 space-y-4">
      {showAvatar && (
        <div className="flex items-center gap-3">
          <Skeleton width={40} height={40} rounded="full" />
          <div className="space-y-2 flex-1">
            <Skeleton height={14} width="60%" />
            <Skeleton height={12} width="40%" />
          </div>
        </div>
      )}
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} height={14} width={i === lines - 1 ? '70%' : '100%'} />
      ))}
    </div>
  )
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex gap-4 px-4 py-3">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} height={12} className="flex-1" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 px-4 py-3 border-b border-white/5">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} height={14} className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}
