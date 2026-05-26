/**
 * Button — Reusable button component with variants, sizes, and loading state.
 */
import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-gradient-to-r from-primary-600 to-purple-600 text-white border-transparent hover:shadow-glow hover:-translate-y-0.5',
  secondary: 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white',
  ghost: 'bg-transparent text-primary-400 border-primary-500/30 hover:bg-primary-500/10 hover:border-primary-500/50',
  danger: 'bg-gradient-to-r from-red-600 to-red-500 text-white border-transparent hover:shadow-glow-red hover:-translate-y-0.5',
  success: 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white border-transparent hover:shadow-glow-green',
  outline: 'bg-transparent text-slate-300 border-slate-600 hover:border-slate-400 hover:text-white',
}

const SIZES = {
  xs: 'px-2.5 py-1.5 text-xs rounded-lg',
  sm: 'px-3.5 py-2 text-sm rounded-xl',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl',
  xl: 'px-8 py-3.5 text-base rounded-xl',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  onClick,
  type = 'button',
  id,
}) {
  const isDisabled = disabled || loading

  return (
    <button
      id={id}
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center gap-2 font-semibold border
        transition-all duration-200 cursor-pointer select-none
        focus:outline-none focus:ring-2 focus:ring-primary-500/40
        disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
        ${VARIANTS[variant] || VARIANTS.primary}
        ${SIZES[size] || SIZES.md}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
    >
      {loading
        ? <Loader2 size={16} className="animate-spin flex-shrink-0" />
        : LeftIcon && <LeftIcon size={15} className="flex-shrink-0" />
      }
      <span>{children}</span>
      {!loading && RightIcon && <RightIcon size={15} className="flex-shrink-0" />}
    </button>
  )
}
