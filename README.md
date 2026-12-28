# FaceVision — AI-Powered Face Detection System

## Overview

**FaceVision** is a full-stack AI-powered Face Detection System built with a decoupled monorepo architecture:

- **Frontend (`frontend/`):** React 19, Vite 6, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts (Emerald Silk, Brushed Gold & White theme)
- **Backend (`backend/`):** Node.js, Express.js (ES Modules), MongoDB + Mongoose, JWT, bcryptjs, Multer, Helmet, Rate Limiting, PDFKit
- **AI Service (`ai-service/`):** Python 3.14, FastAPI, Uvicorn, OpenCV, MediaPipe Tasks API (`blaze_face_short_range.tflite`), NumPy

---

## Architecture

### Local Development
```text
React Frontend (:5173) ──HTTP/JSON──▶ Node.js/Express Backend (:5000) ──HTTP──▶ Python FastAPI AI Service (:8000)
                                                 │
                                                 ▼
                                          MongoDB (:27017)
```

### Production Deployment Architecture
```text
User Browser (HTTPS)
   │
   ▼
React Frontend (Vercel / Netlify)
   │  VITE_API_BASE_URL
   ▼
Node.js Express Backend (Render / Railway, HTTPS + Helmet + Rate Limit)
   ├──▶ MongoDB Atlas (TLS + IP/User Restricted)
   └──▶ Python FastAPI AI Service (Private Render/Docker Service)
```

---

## Features

- JWT Authentication (Register, Login, Profile Update, Change Password, Logout, Protected Routes)
- Image Face Detection (`JPG`, `JPEG`, `PNG`, `WEBP`) with bounding boxes, confidence scores, and downloadable server-annotated JPEG
- Live Browser Webcam Detection (`getUserMedia`, Start/Stop/Pause/Resume/Switch Camera, live bounding boxes, FPS, face counter)
- Persistent MongoDB Detection History (search, filter, sort, pagination, detail modal, delete confirmation, aggregated live sessions)
- Analytics Dashboard & Reports (date-range presets + custom range, period comparison, Recharts visualizations, Daily/Weekly/Monthly reports, CSV & PDF exports)
- ArcFace Face Recognition, Encrypted Face Registration (`AES-256-GCM`), Cross-User Duplicate Detection, 1:1 Face Verification, Face Login, and Multi-Frame Liveness Challenges

---

## Local Development Setup

### 1. Python AI Service (`8000`)
```powershell
cd ai-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Node.js Backend (`5000`)
Ensure MongoDB is running on `127.0.0.1:27017`, copy `backend/.env.example` to `backend/.env`, and run:
```powershell
cd backend
npm install
npm run dev
```

### 3. React Frontend (`5173`)
Copy `frontend/.env.example` to `frontend/.env` and run:
```powershell
cd frontend
npm install
npm run dev
```

---

## Environment Variables

| Service | Variable | Description |
| --- | --- | --- |
| **Frontend** | `VITE_API_BASE_URL` | Public backend API base URL (e.g. `https://api.example.com/api`) |
| **Backend** | `NODE_ENV`, `PORT` | `production` / `development` and server port (`5000`) |
| **Backend** | `MONGODB_URI` | MongoDB / MongoDB Atlas connection string |
| **Backend** | `JWT_SECRET`, `JWT_EXPIRES_IN` | Strong random JWT signing secret and expiry (`7d`) |
| **Backend** | `AI_SERVICE_URL` | Internal/private FastAPI AI service URL |
| **Backend** | `FRONTEND_URL` | Allowed CORS origin for the deployed frontend |
| **Backend** | `AI_REQUEST_TIMEOUT`, `MAX_IMAGE_SIZE_MB` | Upstream timeout (`30000` ms) and upload limit (`10` MB) |
| **AI Service** | `ENVIRONMENT`, `PORT` | `production` / `development` and port (`8000`) |
| **AI Service** | `MAX_IMAGE_SIZE_MB`, `MIN_DETECTION_CONFIDENCE` | Max upload MB (`10`) and MediaPipe threshold (`0.5`) |

---

## Production Deployment Instructions

1. **MongoDB Atlas:** Create a cluster, dedicated database user, and restricted network access; copy the `MONGODB_URI` connection string.
2. **Backend & AI Service (Render):** Deploy using `render.yaml` (`facevision-ai-service` as a private Docker service and `facevision-backend` as a Node web service). Set `MONGODB_URI` and `FRONTEND_URL` in Render's environment settings.
3. **Frontend (Vercel / Netlify):** Connect `frontend/`, set `VITE_API_BASE_URL=https://<your-backend-domain>/api`, build with `npm run build` (`dist/`). `vercel.json` and `public/_redirects` handle React Router SPA fallback.

---

## Testing Commands

- **AI Service:**
  ```powershell
  cd ai-service
  .\venv\Scripts\python.exe -m pytest tests/test_api_routes.py -v
  .\venv\Scripts\python.exe -m unittest discover -s tests -v
  ```
- **Frontend Build:**
  ```powershell
  cd frontend
  npm run build
  ```

---

## Known Limitations

- Browser webcam access (`getUserMedia`) requires a secure context (`https://` in production or `localhost` in development).
- Physical webcam capture was not tested in the headless CI/build environment (verified via mocked `VideoCapture` streams).
