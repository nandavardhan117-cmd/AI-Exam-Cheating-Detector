/**
 * Exam API service — start, end, fetch exams.
 */
import api from './api'

export const examService = {
  async startExam(examTitle, durationMinutes) {
    const response = await api.post('/exam/start', {
      exam_title: examTitle,
      duration_minutes: durationMinutes,
    })
    return response.data
  },

  async endExam(examId, reason = 'completed') {
    const response = await api.post('/exam/end', { exam_id: examId, reason })
    return response.data
  },

  async getMyExams() {
    const response = await api.get('/exam/my-exams')
    return response.data
  },

  async getActiveExam() {
    const response = await api.get('/exam/active')
    return response.data
  },

  async sendFrame(examId, frameBase64, audioLevel = 0) {
    const response = await api.post('/detect/frame', {
      exam_id: examId,
      frame_base64: frameBase64,
      audio_level: audioLevel,
    })
    return response.data
  },

  async sendBrowserEvent(examId, eventType) {
    const response = await api.post('/detect/browser-event', {
      exam_id: examId,
      event_type: eventType,
    })
    return response.data
  },

  async getReport(examId) {
    const response = await api.get(`/reports/${examId}`)
    return response.data
  },

  async getMyReports() {
    const user = JSON.parse(localStorage.getItem('proctor_user') || '{}')
    const response = await api.get(`/reports/student/${user.id}`)
    return response.data
  },
}
