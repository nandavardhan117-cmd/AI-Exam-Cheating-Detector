/**
 * Sidebar — Admin/Student dashboard navigation sidebar.
 */
import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Shield, LayoutDashboard, BookOpen, BarChart3,
  Users, FileText, Settings, LogOut, ChevronLeft
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const studentLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/dashboard/exams', icon: BookOpen, label: 'My Exams' },
  { to: '/dashboard/reports', icon: FileText, label: 'Reports' },
]

const adminLinks = [
  { to: '/admin', icon: LayoutDashboard, label: 'Overview' },
  { to: '/admin/students', icon: Users, label: 'Students' },
  { to: '/admin/live', icon: BarChart3, label: 'Live Monitor' },
  { to: '/admin/reports', icon: FileText, label: 'Reports' },
]

export default function Sidebar({ collapsed = false, onToggle }) {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const links = isAdmin ? adminLinks : studentLinks

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <motion.aside
      className="h-screen flex flex-col glass border-r border-white/5 relative"
      animate={{ width: collapsed ? 70 : 240 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center flex-shrink-0 shadow-glow">
          <Shield size={18} className="text-white" />
        </div>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="font-display text-lg font-bold whitespace-nowrap"
          >
            <span className="gradient-text">Proctor</span>
            <span className="text-white">AI</span>
          </motion.span>
        )}
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="px-4 py-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav Links */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
              ${isActive
                ? 'bg-primary-500/15 text-primary-300 border border-primary-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
              }
            `}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom actions */}
      <div className="px-2 py-4 border-t border-white/5 space-y-1">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-red-400 hover:bg-red-500/5 transition-all"
        >
          <LogOut size={18} className="flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      {onToggle && (
        <button
          onClick={onToggle}
          className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-dark-100 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors z-10"
        >
          <motion.div animate={{ rotate: collapsed ? 180 : 0 }}>
            <ChevronLeft size={12} />
          </motion.div>
        </button>
      )}
    </motion.aside>
  )
}
