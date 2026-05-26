/**
 * LiveAlertsPanel — Real-time scrolling violation alerts feed.
 */
import { useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, XCircle, AlertCircle, X, Bell } from 'lucide-react'
import { useExamContext } from '../../context/ExamContext'
import { VIOLATION_LABELS } from '../../utils/constants'

const ALERT_ICONS = {
  warning: <AlertTriangle size={14} className="text-amber-400 flex-shrink-0" />,
  error:   <XCircle size={14} className="text-red-400 flex-shrink-0" />,
  info:    <AlertCircle size={14} className="text-blue-400 flex-shrink-0" />,
}

const ALERT_STYLES = {
  warning: 'border-amber-500/25 bg-amber-500/8',
  error:   'border-red-500/30 bg-red-500/8',
  info:    'border-blue-500/25 bg-blue-500/8',
}

function AlertItem({ alert, onDismiss }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 30, height: 0 }}
      animate={{ opacity: 1, x: 0, height: 'auto' }}
      exit={{ opacity: 0, x: 30, height: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className={`flex items-start gap-2.5 p-3 rounded-xl border mb-2 ${ALERT_STYLES[alert.type] || ALERT_STYLES.warning}`}
    >
      {ALERT_ICONS[alert.type] || ALERT_ICONS.warning}
      <p className="text-xs text-slate-200 flex-1 leading-relaxed">{alert.message}</p>
      <button
        onClick={() => onDismiss(alert.id)}
        className="text-slate-600 hover:text-slate-400 transition-colors flex-shrink-0"
      >
        <X size={12} />
      </button>
    </motion.div>
  )
}

export default function LiveAlertsPanel({ maxHeight = 300 }) {
  const { alerts, dismissAlert, violations } = useExamContext()
  const scrollRef = useRef(null)

  // Auto-scroll to latest alert
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
  }, [alerts.length])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Bell size={14} className="text-amber-400" />
          Live Alerts
          {alerts.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold">
              {alerts.length}
            </span>
          )}
        </h3>
        <span className="text-xs text-slate-500">{violations.length} total</span>
      </div>

      <div
        ref={scrollRef}
        className="overflow-y-auto"
        style={{ maxHeight }}
      >
        <AnimatePresence mode="popLayout">
          {alerts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-2">
                <AlertCircle size={18} className="text-emerald-500" />
              </div>
              <p className="text-xs text-slate-500">No alerts — stay focused!</p>
            </motion.div>
          ) : (
            alerts.map(alert => (
              <AlertItem key={alert.id} alert={alert} onDismiss={dismissAlert} />
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
