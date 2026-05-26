# 🎓 ProctorAI — AI Exam Cheating Detector

A production-ready AI proctoring platform with real-time cheating detection, premium glassmorphism dark UI, WebSocket communication, and comprehensive analytics.

![ProctorAI](https://img.shields.io/badge/ProctorAI-v1.0.0-6366f1?style=for-the-badge)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?style=for-the-badge&logo=fastapi)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)

---

## 🚀 Features

- **Real-time AI Detection**: Face, eye tracking, head pose, phone detection, emotion analysis
- **Live WebSocket Monitoring**: Admin dashboard with live student feeds
- **Cheating Score System**: Weighted scoring with decay, auto-submit at threshold
- **Premium UI**: Glassmorphism dark mode with Framer Motion animations
- **JWT Authentication**: Role-based access (Student/Admin)
- **Full Reports**: Violation timeline, screenshots, AI-generated summaries
- **Analytics Dashboard**: Charts, statistics, student reports

---

## 📋 Prerequisites

- **Node.js** 18+
- **Python** 3.11+
- **MongoDB Atlas** account
- **pip** package manager

---

## 🛠️ Setup Instructions

### 1. Clone & Configure Environment

```bash
# Copy environment files
cp .env.example .env

# Edit .env with your values:
# MONGODB_URL=mongodb+srv://user:pass@cluster.mongodb.net/proctorAI
# SECRET_KEY=your-super-secret-jwt-key-here
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start backend server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at: `http://localhost:8000`
API docs at: `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at: `http://localhost:5173`

---

## 🤖 AI Models

The system uses the following AI models:

| Model | Download Size | Purpose |
|-------|--------------|---------|
| YOLOv8n | ~6MB | Phone/object detection |
| MediaPipe FaceMesh | ~5MB | Face + eye tracking |
| DeepFace | ~100MB | Emotion detection |

**Models are downloaded automatically on first startup.** YOLOv8n model is bundled in `backend/models/` directory.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login + get JWT |
| POST | `/exam/start` | Start exam session |
| POST | `/exam/end` | End exam session |
| POST | `/detect/frame` | Process webcam frame |
| GET | `/reports/{id}` | Get exam report |
| GET | `/students/live` | Get live students (admin) |
| GET | `/analytics` | Get analytics data |
| WS | `/ws/monitor` | WebSocket monitor |

---

## 🏗️ Project Structure

```
MAIN PROJECT/
├── frontend/           # React + Vite + Tailwind
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Route-level pages
│   │   ├── hooks/      # Custom React hooks
│   │   ├── context/    # Auth + Exam context
│   │   ├── services/   # Axios API + WebSocket
│   │   └── utils/      # Helpers + constants
│   └── package.json
├── backend/            # FastAPI + AI modules
│   ├── app/
│   │   ├── api/        # REST endpoints
│   │   ├── ai/         # AI detection modules
│   │   ├── websocket/  # WebSocket handlers
│   │   ├── services/   # Business logic
│   │   ├── models/     # Pydantic models
│   │   └── main.py     # FastAPI entrypoint
│   └── requirements.txt
├── .env.example
└── README.md
```

---

## 🎯 Cheating Score System

| Violation | Score |
|-----------|-------|
| Looking away | +5 |
| Multiple faces | +20 |
| Phone detected | +25 |
| No face in frame | +10 |
| Tab switch | +15 |
| Fullscreen exit | +15 |
| Talking detected | +10 |
| Suspicious emotion | +8 |
| Head turned | +7 |

- Score **decays** 1 point/second when no violations
- Exam **auto-submits** when score ≥ 85

---

## 🚀 Deployment

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy to Vercel via CLI or GitHub integration
```

### Backend (Render)
1. Create new Web Service on Render
2. Connect your GitHub repository
3. Set root directory to `backend`
4. Build command: `pip install -r requirements.txt`
5. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. Add environment variables from `.env.example`

---

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest tests/ -v

# Frontend tests
cd frontend
npm run test
```

---

## 🔐 Environment Variables

See `.env.example` for all required variables.

---

## 📄 License

MIT License — ProctorAI © 2024
