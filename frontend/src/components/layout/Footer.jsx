/**
 * Footer — Minimal dark footer for landing page.
 */
import { Link } from 'react-router-dom'
import { Shield, Globe, Code2, Mail } from 'lucide-react'

const socialLinks = [
  { Icon: Globe,  href: '#', label: 'Website' },
  { Icon: Code2,  href: '#', label: 'GitHub'  },
  { Icon: Mail,   href: '#', label: 'Contact' },
]

export default function Footer() {
  return (
    <footer className="border-t border-white/5 py-12 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center">
                <Shield size={18} className="text-white" />
              </div>
              <span className="font-display text-xl font-bold">
                <span className="gradient-text">Proctor</span>
                <span className="text-white">AI</span>
              </span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed max-w-xs">
              The most advanced AI-powered exam proctoring platform. Real-time detection,
              intelligent monitoring, and comprehensive analytics.
            </p>
            <div className="flex items-center gap-3 mt-5">
              {socialLinks.map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="p-2 rounded-lg bg-white/5 text-slate-500 hover:text-white hover:bg-white/10 transition-all"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Product</h4>
            <ul className="space-y-2.5">
              {['Features', 'Pricing', 'How It Works', 'Security'].map(item => (
                <li key={item}>
                  <a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Company</h4>
            <ul className="space-y-2.5">
              {['About', 'Blog', 'Careers', 'Contact'].map(item => (
                <li key={item}>
                  <a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="h-px bg-white/5 my-6" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <p>© 2024 ProctorAI. All rights reserved.</p>
          <div className="flex gap-5">
            <a href="#" className="hover:text-slate-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-slate-400 transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
