/**
 * WebcamMonitor — Real-time webcam feed with AI overlay indicators.
 */
import { useRef, useEffect } from 'react'
import Webcam from 'react-webcam'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, CameraOff, Wifi, WifiOff } from 'lucide-react'
import { useExamContext } from '../../context/ExamContext'

const WEBCAM_CONSTRAINTS = {
  width: { ideal: 640 },
  height: { ideal: 480 },
  facingMode: 'user',
}

export default function WebcamMonitor({ webcamRef, className = '' }) {
  const { cheatingScore, aiStatus, detectionResult } = useExamContext()

  const isHighRisk = cheatingScore >= 60
  const isCritical = cheatingScore >= 85
  const noFace = detectionResult?.face_count === 0
  const multipleFaces = detectionResult?.face_count > 1

  return (
    <div className={`relative rounded-2xl overflow-hidden ${className}`}>
      {/* Glow ring based on risk level */}
      <div className={`absolute inset-0 rounded-2xl z-10 pointer-events-none transition-all duration-500 ${
        isCritical ? 'glow-ring-danger' : isHighRisk ? 'shadow-[0_0_0_2px_rgba(249,115,22,0.5),0_0_20px_rgba(249,115,22,0.3)]' : 'glow-ring'
      }`} />

      {/* Webcam */}
      <Webcam
        ref={webcamRef}
        audio={false}
        screenshotFormat="image/jpeg"
        screenshotQuality={0.7}
        videoConstraints={WEBCAM_CONSTRAINTS}
        className="w-full h-full object-cover rounded-2xl"
        mirrored
        onUserMediaError={() => {}}
      />

      {/* Scan line animation */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
        <motion.div
          className="absolute w-full h-0.5 bg-gradient-to-r from-transparent via-primary-400/50 to-transparent"
          animate={{ top: ['0%', '100%'] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />
      </div>

      {/* Corner brackets (AI scan aesthetic) */}
      {['top-2 left-2', 'top-2 right-2', 'bottom-2 left-2', 'bottom-2 right-2'].map((pos, i) => (
        <div key={i} className={`absolute ${pos} w-5 h-5 pointer-events-none`}>
          <div className={`absolute ${i < 2 ? 'top-0' : 'bottom-0'} ${i % 2 === 0 ? 'left-0' : 'right-0'} w-4 h-4 border-primary-400/60 ${
            i === 0 ? 'border-t-2 border-l-2' :
            i === 1 ? 'border-t-2 border-r-2' :
            i === 2 ? 'border-b-2 border-l-2' : 'border-b-2 border-r-2'
          }`} />
        </div>
      ))}

      {/* Face count overlay */}
      <AnimatePresence>
        {noFace && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-red-900/40 backdrop-blur-sm rounded-2xl"
          >
            <div className="text-center">
              <CameraOff size={32} className="text-red-400 mx-auto mb-2" />
              <p className="text-red-300 text-sm font-semibold">No Face Detected</p>
            </div>
          </motion.div>
        )}
        {multipleFaces && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-3 left-3 right-3 bg-red-500/20 backdrop-blur-sm border border-red-500/40 rounded-xl px-3 py-2"
          >
            <p className="text-red-300 text-xs font-semibold text-center">
              ⚠️ Multiple faces detected ({detectionResult?.face_count})
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom status bar */}
      <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-emerald-400 font-medium">AI Active</span>
        </div>
        <div className="flex items-center gap-2">
          <Camera size={12} className="text-slate-400" />
          <span className="text-xs text-slate-400">
            {detectionResult?.face_count ?? 0} face{detectionResult?.face_count !== 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </div>
  )
}
