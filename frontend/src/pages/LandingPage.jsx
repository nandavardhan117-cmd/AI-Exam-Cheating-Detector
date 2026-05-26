/**
 * LandingPage — Premium hero, features, stats, testimonials, CTA.
 */
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import {
  Shield, Eye, Smartphone, Brain, Mic, Monitor,
  BarChart3, Zap, Lock, Users, CheckCircle, ArrowRight,
  Star, TrendingUp, Activity, Globe
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

const FEATURES = [
  { icon: Eye,        title: 'Eye Tracking',       desc: 'MediaPipe iris detection tracks gaze direction in real-time. Instantly flags looking away.',        color: '#6366f1' },
  { icon: Users,      title: 'Multi-Face Detection', desc: 'Detects multiple people in frame immediately. Zero tolerance for unauthorized assistance.',         color: '#8b5cf6' },
  { icon: Smartphone, title: 'Phone Detection',     desc: 'YOLOv8 identifies phones, books, and forbidden objects with 95%+ accuracy.',                       color: '#06b6d4' },
  { icon: Brain,      title: 'Emotion Analysis',    desc: 'DeepFace AI reads stress, fear, and suspicious emotions that may indicate cheating.',               color: '#ec4899' },
  { icon: Mic,        title: 'Audio Detection',     desc: 'Real-time microphone analysis catches talking, multiple voices, and suspicious sounds.',             color: '#10b981' },
  { icon: Monitor,    title: 'Tab Monitoring',      desc: 'Browser-level detection for tab switching, fullscreen exits, and focus loss events.',               color: '#f59e0b' },
]

const STATS = [
  { value: '99.2%', label: 'Detection Accuracy', icon: TrendingUp },
  { value: '< 2s',  label: 'Real-time Latency',  icon: Zap },
  { value: '50K+',  label: 'Exams Monitored',    icon: Shield },
  { value: '200+',  label: 'Institutions',        icon: Globe },
]

const TESTIMONIALS = [
  {
    name: 'Dr. Sarah Mitchell',
    role: 'Head of Academic Integrity, MIT',
    text: 'ProctorAI has completely transformed how we conduct online exams. The accuracy is remarkable and the interface is beautifully designed.',
    rating: 5,
  },
  {
    name: 'Prof. James Chen',
    role: 'Director of Online Education, Stanford',
    text: 'We caught 3x more cheating incidents in the first month. The AI reports are detailed and actionable for our review board.',
    rating: 5,
  },
  {
    name: 'Emily Rodriguez',
    role: 'Exam Coordinator, Harvard Extension',
    text: 'The admin dashboard is a dream. Real-time monitoring of 200+ simultaneous students has never been this easy.',
    rating: 5,
  },
]

function FeatureCard({ feature, index }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-50px' })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay: index * 0.08, duration: 0.5 }}
      className="glass-card p-6 group"
    >
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-all duration-300 group-hover:scale-110"
        style={{ background: `${feature.color}18`, boxShadow: `0 0 16px ${feature.color}20` }}
      >
        <feature.icon size={22} style={{ color: feature.color }} />
      </div>
      <h3 className="text-base font-semibold text-white mb-2">{feature.title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
    </motion.div>
  )
}

function StatCard({ stat, index }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={inView ? { opacity: 1, scale: 1 } : {}}
      transition={{ delay: index * 0.1 }}
      className="text-center"
    >
      <div className="text-4xl md:text-5xl font-display font-bold gradient-text mb-2">{stat.value}</div>
      <p className="text-sm text-slate-500">{stat.label}</p>
    </motion.div>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-dark-400 overflow-x-hidden">
      <Navbar />

      {/* ── Hero Section ── */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-24 pb-20 overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-primary-600/10 blur-[120px]" />
          <div className="absolute top-1/3 left-1/4 w-[300px] h-[300px] rounded-full bg-purple-600/8 blur-[80px]" />
          <div className="absolute top-1/2 right-1/4 w-[250px] h-[250px] rounded-full bg-cyan-600/8 blur-[80px]" />
          {/* Grid lines */}
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: 'linear-gradient(rgba(99,102,241,1) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,1) 1px, transparent 1px)', backgroundSize: '60px 60px' }}
          />
        </div>

        <div className="max-w-5xl mx-auto text-center relative z-10">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary-500/25 bg-primary-500/8 mb-8"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse" />
            <span className="text-xs font-semibold text-primary-300">AI-Powered Exam Proctoring</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-5xl md:text-7xl font-display font-bold leading-tight mb-6"
          >
            <span className="text-white">Intelligent Exam</span>
            <br />
            <span className="gradient-text">Proctoring with AI</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Real-time cheating detection using computer vision, eye tracking, phone detection,
            and emotion analysis. Trusted by top universities worldwide.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/register"
              className="btn-primary flex items-center gap-2 text-base px-8 py-3.5"
            >
              Start Free Trial
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="btn-ghost flex items-center gap-2 text-base px-8 py-3.5"
            >
              Sign In
            </Link>
          </motion.div>

          {/* Trust badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex items-center justify-center gap-6 mt-12 text-xs text-slate-600"
          >
            {['No credit card required', 'GDPR compliant', 'SOC 2 certified'].map(t => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle size={12} className="text-emerald-500" />
                {t}
              </span>
            ))}
          </motion.div>
        </div>

        {/* Floating cards preview */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.8 }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-4xl px-6"
        >
          <div className="glass-card p-4 flex items-center gap-4 opacity-60">
            <div className="flex gap-2">
              {['emerald', 'amber', 'red'].map((c, i) => (
                <div key={i} className={`w-2.5 h-2.5 rounded-full bg-${c}-400`} />
              ))}
            </div>
            <div className="flex gap-3 text-xs text-slate-500 overflow-hidden">
              <span className="text-emerald-400">✓ Face detected</span>
              <span className="text-red-400">⚠ Phone detected (+25)</span>
              <span className="text-amber-400">⚠ Looking away (+5)</span>
              <span className="text-primary-400">Score: 42</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Stats Section ── */}
      <section id="stats" className="py-20 px-6 border-y border-white/5">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-10">
          {STATS.map((stat, i) => <StatCard key={stat.label} stat={stat} index={i} />)}
        </div>
      </section>

      {/* ── Features Section ── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-xs font-semibold text-primary-400 uppercase tracking-widest"
            >
              AI Detection Suite
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-4xl font-display font-bold text-white mt-3 mb-4"
            >
              Every angle covered
            </motion.h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              6 independent AI modules working in parallel to catch cheating from every possible angle.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => <FeatureCard key={f.title} feature={f} index={i} />)}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="py-24 px-6 border-t border-white/5">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-display font-bold text-white mb-4">How It Works</h2>
            <p className="text-slate-500">From student registration to final AI report in 3 simple steps.</p>
          </div>
          <div className="space-y-6">
            {[
              { step: '01', title: 'Student Takes Exam', desc: 'Student enters fullscreen exam mode. Webcam, microphone, and browser monitoring activates automatically.' },
              { step: '02', title: 'AI Monitors in Real-Time', desc: 'Frames are sent to the backend every second. All 6 AI modules analyze simultaneously and update the cheating score.' },
              { step: '03', title: 'Admin Reviews Reports', desc: 'Administrators see live dashboards, get instant alerts, and receive comprehensive AI-generated reports for each session.' },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex gap-6 items-start glass-card p-6"
              >
                <div className="text-4xl font-display font-bold gradient-text opacity-50 flex-shrink-0">{item.step}</div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">{item.title}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-24 px-6 border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-display font-bold text-white mb-4">Trusted by educators</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-6"
              >
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} size={14} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-400 leading-relaxed mb-5">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-primary flex items-center justify-center text-xs font-bold text-white">
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-6 border-t border-white/5">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card p-12 relative overflow-hidden"
          >
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-primary-600/15 blur-3xl" />
            </div>
            <h2 className="text-4xl font-display font-bold text-white mb-4 relative">
              Ready to protect academic integrity?
            </h2>
            <p className="text-slate-400 mb-8 relative">
              Join thousands of educators using ProctorAI to ensure fair examinations.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center relative">
              <Link to="/register" className="btn-primary flex items-center justify-center gap-2 px-8 py-3.5 text-base">
                Get Started Free <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn-ghost px-8 py-3.5 text-base">
                Sign In
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
