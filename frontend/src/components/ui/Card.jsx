/**
 * Card — Glassmorphism card container with optional header and footer.
 */
import { motion } from 'framer-motion'

export function Card({
  children,
  className = '',
  hover = false,
  padding = 'md',
  onClick,
}) {
  const paddings = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6', xl: 'p-8' }
  const Tag = onClick ? motion.div : 'div'
  const motionProps = hover
    ? { whileHover: { y: -3, scale: 1.01 }, transition: { type: 'spring', stiffness: 300, damping: 25 } }
    : {}

  return (
    <Tag
      onClick={onClick}
      className={`glass-card ${paddings[padding] || paddings.md} ${onClick ? 'cursor-pointer' : ''} ${className}`}
      {...(onClick ? motionProps : {})}
    >
      {children}
    </Tag>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon, className = '' }) {
  return (
    <div className={`flex items-start justify-between mb-4 ${className}`}>
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-primary-500/15 flex items-center justify-center flex-shrink-0">
            <Icon size={16} className="text-primary-400" />
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-white leading-tight">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}

export function CardDivider() {
  return <div className="h-px bg-white/5 my-4" />
}

export function CardFooter({ children, className = '' }) {
  return (
    <div className={`border-t border-white/5 pt-4 mt-4 ${className}`}>
      {children}
    </div>
  )
}

export default Card
