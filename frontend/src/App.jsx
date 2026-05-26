/**
 * App.jsx — Root component with routing, context providers, lazy loading.
 */
import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ExamProvider } from './context/ExamContext'
import ProtectedRoute from './components/auth/ProtectedRoute'

// Lazy-loaded pages for code splitting
const LandingPage      = lazy(() => import('./pages/LandingPage'))
const LoginPage        = lazy(() => import('./pages/LoginPage'))
const RegisterPage     = lazy(() => import('./pages/RegisterPage'))
const ForgotPassword   = lazy(() => import('./pages/ForgotPasswordPage'))
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'))
const ExamPage         = lazy(() => import('./pages/ExamPage'))
const AdminDashboard   = lazy(() => import('./pages/AdminDashboard'))
const NotFoundPage     = lazy(() => import('./pages/NotFoundPage'))

// Page-level loading fallback
function PageLoader() {
  return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
        <p className="text-slate-500 text-sm font-medium">Loading...</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ExamProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public routes */}
              <Route path="/"                element={<LandingPage />} />
              <Route path="/login"           element={<LoginPage />} />
              <Route path="/register"        element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              {/* Student routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute requiredRole="student">
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exam/:examId"
                element={
                  <ProtectedRoute requiredRole="student">
                    <ExamPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Redirect old paths */}
              <Route path="/admin/*" element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              } />

              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ExamProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
