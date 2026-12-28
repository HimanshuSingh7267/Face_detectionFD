# FaceVision Architecture Overview

## Service Boundaries

1. **Frontend (`frontend/`, Port 5173)**
   - React + Vite + Tailwind CSS single-page application.
   - Communicates exclusively with the Node.js Backend API via Axios (`VITE_API_URL`).

2. **Backend (`backend/`, Port 5000)**
   - Node.js + Express REST API using ES Modules.
   - Handles authentication, request validation, file upload orchestration, MongoDB persistence, and forwarding inference requests to the Python AI Service (`AI_SERVICE_URL`).

3. **AI Service (`ai-service/`, Port 8000)**
   - Independent FastAPI + Uvicorn microservice.
   - Owns all computer-vision and face detection pipelines (OpenCV / MediaPipe / NumPy).
   - Never mixed into Node.js; communicates over HTTP/JSON.
