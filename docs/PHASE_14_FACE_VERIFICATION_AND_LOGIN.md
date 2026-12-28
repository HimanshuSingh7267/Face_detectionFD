# Phase 14 – Face Verification, Face Login & Liveness Detection

## 1. Implemented Features

- **1:1 Face Verification (`POST /api/v1/face-auth/verify`):** Compares live liveness-verified frames exclusively against the authenticated user's AES-256-GCM encrypted `FaceProfile` template.
- **1:1 Face Login (`POST /api/v1/auth/face-login`):** Pre-authentication login bound to a claimed account email and a single-use cryptographic challenge; issues the standard Phase 6 JWT only after liveness and 1:1 face verification pass.
- **Challenge-Response Replay Protection (`POST /api/v1/face-auth/challenge`):** Generates single-use 24-byte random hex nonces with 60-second expiry, bound to `userId` or claimed `email`.
- **Multi-Frame Liveness Detection (`POST /api/v1/liveness/analyze`):** Analyzes 2–5 sequential frames for single-face presence, bounding-box size, confidence, Laplacian sharpness, temporal pixel variation, and head-movement challenge completion.
- **Separate Purpose Consent & Withdrawal (`POST/DELETE /api/v1/face-auth/consent`):** Registration consent does not grant verification consent; withdrawing consent disables face verification and deletes the user's `FaceProfile`.
- **Security Audit Logging (`VerificationAudit`):** Records minimal verification events (`user`, `method`, `result`, `livenessStatus`, `failureCategory`, `challengeId`, `ipAddress`) with a 90-day TTL index and zero raw images, embeddings, or tokens.

## 2. Backend & AI Service APIs

### Node.js Backend
- `GET /api/v1/face-auth/status` (Protected)
- `POST /api/v1/face-auth/consent` (Protected)
- `DELETE /api/v1/face-auth/consent` (Protected — withdraws consent & removes profile)
- `POST /api/v1/face-auth/challenge` (Authenticated or pre-auth with `{ email }`)
- `POST /api/v1/face-auth/verify` (Protected, `multipart/form-data`: `challengeId`, `frames[]`)
- `POST /api/v1/auth/face-login` (Public, rate-limited, `multipart/form-data`: `email`, `challengeId`, `frames[]`)

### Python FastAPI AI Service
- `GET /api/v1/liveness/health`
- `POST /api/v1/liveness/analyze` (`frames[]`, `challengeType`)

## 3. Liveness Detection Method & Limitations

- **Method:** Evaluates temporal pixel deltas across sequential frames, Laplacian sharpness, face bounding-box quality, and directional horizontal face-center shifts (`turn_left`, `turn_right`, `center_steady`).
- **Known Limitations:** Lightweight heuristic temporal/challenge liveness flags static identical-frame replays and missing/multi-face frames, but browser-injected virtual cameras or sophisticated 3D masks/deepfakes cannot be 100% prevented without hardware depth sensors or dedicated anti-spoofing neural networks. Inconclusive results never authenticate the user; password login remains available as a fallback.

## 4. Verification Threshold & Security

- **1:1 Threshold (`FACE_VERIFICATION_THRESHOLD=0.55`):** Calibrated above the Phase 13 inconclusive floor (`0.45`) to balance False Acceptance Rate (FAR) and False Rejection Rate (FRR) on ArcFace `512`-D L2-normalized embeddings.
- **Security Controls:** Rate-limited challenge creation and face-login endpoints, 5-attempt account/IP cooldown lockout, atomic single-use challenge consumption, generic `401` errors on face login to prevent account enumeration, and zero exposure of raw embeddings or similarity scores to the frontend.
