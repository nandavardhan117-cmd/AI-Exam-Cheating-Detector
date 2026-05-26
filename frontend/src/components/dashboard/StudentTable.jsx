/**
 * StudentTable — Sortable/searchable table of students for admin.
 */
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Search, ChevronUp, ChevronDown, Eye, AlertTriangle, CheckCircle } from 'lucide-react'
import { scoreToColor, scoreToVerdict, formatDate, getInitials } from '../../utils/helpers'

function ScoreBadge({ score }) {
  const color = scoreToColor(score)
  const { label } = scoreToVerdict(score)
  return (
    <span
      className="text-xs font-semibold px-2.5 py-1 rounded-full"
      style={{ background: `${color}18`, color }}
    >
      {label} ({Math.round(score)})
    </span>
  )
}

export default function StudentTable({ students = [], onViewReport, loading = false }) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState('name')
  const [sortDir, setSortDir] = useState('asc')

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const filtered = students
    .filter(s =>
      s.student_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.exam_title?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      let va = a[sortKey] ?? ''
      let vb = b[sortKey] ?? ''
      if (typeof va === 'string') va = va.toLowerCase()
      if (typeof vb === 'string') vb = vb.toLowerCase()
      return sortDir === 'asc' ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1)
    })

  const SortIcon = ({ col }) => sortKey === col
    ? (sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)
    : null

  return (
    <div className="glass-card overflow-hidden">
      {/* Search bar */}
      <div className="p-4 border-b border-white/5">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search students or exams..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="glass-input pl-9 py-2.5 text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              {[
                { key: 'student_name', label: 'Student' },
                { key: 'exam_title', label: 'Exam' },
                { key: 'cheating_score', label: 'Score' },
                { key: 'violations_count', label: 'Violations' },
                { key: 'started_at', label: 'Started' },
                { key: null, label: 'Actions' },
              ].map(col => (
                <th
                  key={col.label}
                  onClick={() => col.key && handleSort(col.key)}
                  className={col.key ? 'cursor-pointer hover:text-white select-none' : ''}
                >
                  <span className="flex items-center gap-1">
                    {col.label}
                    {col.key && <SortIcon col={col.key} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j}><div className="skeleton h-4 rounded" /></td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-slate-500 text-sm">
                  No students found
                </td>
              </tr>
            ) : (
              filtered.map((student, i) => (
                <motion.tr
                  key={student.student_id || student.id || i}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  {/* Student name */}
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                        {getInitials(student.student_name)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{student.student_name}</p>
                        <p className="text-xs text-slate-500">{student.email || 'Student'}</p>
                      </div>
                    </div>
                  </td>

                  {/* Exam */}
                  <td>
                    <p className="text-sm text-slate-300 max-w-[160px] truncate">
                      {student.exam_title || student.title || '—'}
                    </p>
                  </td>

                  {/* Score */}
                  <td>
                    <ScoreBadge score={student.cheating_score || 0} />
                  </td>

                  {/* Violations count */}
                  <td>
                    <span className="text-sm text-slate-300 flex items-center gap-1.5">
                      {(student.violations_count || 0) > 0
                        ? <AlertTriangle size={13} className="text-amber-400" />
                        : <CheckCircle size={13} className="text-emerald-400" />
                      }
                      {student.violations_count || 0}
                    </span>
                  </td>

                  {/* Started */}
                  <td>
                    <span className="text-xs text-slate-500">
                      {formatDate(student.started_at)}
                    </span>
                  </td>

                  {/* Actions */}
                  <td>
                    <button
                      onClick={() => onViewReport?.(student)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-primary-400 hover:text-white hover:bg-primary-500/15 transition-all border border-primary-500/20 hover:border-primary-500/40"
                    >
                      <Eye size={12} />
                      Report
                    </button>
                  </td>
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-white/5 flex items-center justify-between">
        <p className="text-xs text-slate-500">
          {filtered.length} of {students.length} students
        </p>
        {filtered.length > 0 && (
          <p className="text-xs text-slate-600">
            Avg score: {Math.round(filtered.reduce((a, s) => a + (s.cheating_score || 0), 0) / filtered.length)}
          </p>
        )}
      </div>
    </div>
  )
}
