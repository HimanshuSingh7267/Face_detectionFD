# Phase 15 – FaceVision Security Audit Report

## 1. Scope Reviewed

- **Frontend (`frontend/src/`):** `AuthContext.jsx`, `api.js`, `ProtectedRoute.jsx`, `useCamera.js`, `useFaceDetection.js`, `useFaceVerification.js`, `FaceRegistration.jsx`, `FaceVerification.jsx`, `FaceLogin.jsx`.
- **Backend (`backend/src/`):** `env.js`, `app.js`, `auth.middleware.js`, `auth.service.js`, `faceEncryption.service.js`, `faceRegistration.service.js`, `duplicateDetection.service.js`, `faceVerification.service.js`, `faceChallenge.service.js`, `history.service.js`, `analytics.service.js`, `error.middleware.js`.
- **Python AI Service (`ai-service/app/`):** `main.py`, `detection_routes.py`, `recognition_routes.py`, `liveness_routes.py`, `config.py`.

---

## 2. Identified Vulnerabilities & Gaps

| Severity | Finding | Current State | Remediation Plan |
| --- | --- | --- | --- |
| **High** | **No server-side token revocation / long-lived access JWT** | `generateToken()` issues a 7-day JWT; `/logout` does not revoke sessions server-side. | Introduce short-lived access tokens (`15m`), `tokenVersion` on `User`, and a MongoDB `RefreshToken` model with rotation, reuse detection, and server-side revocation on logout. |
| **High** | **No key versioning or key rotation for biometric encryption** | `faceEncryption.service.js` uses a single `FACE_ENCRYPTION_KEY` (with fallback to `JWT_SECRET`) and no `keyVersion` on `FaceProfile`. | Add `security.config.js`, `keyManagement.service.js`, and `encryption.service.js` with `keyVersion` tracking, multi-key decryption for rotation, and strict production key validation. |
| **Medium** | **Decrypted biometric buffers not zeroed after use** | `Float32Array` / `Buffer` allocations in `faceEncryption.service.js` remain until GC. | Zero-fill temporary buffers (`buf.fill(0)`) in `finally` blocks after encryption/decryption. |
| **Medium** | **Frontend logout does not broadcast stream/request abort** | Logging out clears `localStorage`, but active camera tracks on other hooks only stop on unmount. | Dispatch `facevision:logout` event so active camera/verification hooks stop tracks and abort requests immediately, and add automatic `401` refresh-token retry in `api.js`. |
| **Low** | **No internal service key option between Node.js and FastAPI** | FastAPI trusts any caller on its network interface. | Support optional `INTERNAL_API_KEY` (`X-Internal-Service-Key`) header validation when configured in production. |

---

## 3. Verified Controls Already in Place

- `bcryptjs` password hashing (cost factor 12) with `select: false` and `toJSON` stripping.
- Helmet security headers, CORS origin restriction (`FRONTEND_URL`), and rate limiting on `/api`, `/api/v1/auth`, `/api/v1/face-auth/challenge`, and `/api/v1/auth/face-login`.
- Single-use 60s cryptographic challenges bound to `userId` or claimed `email`.
- Strict user-ID scoping (`req.user._id`) on all detection history, analytics, CSV/PDF exports, registration, and 1:1 verification endpoints.
- Zero permanent storage of raw uploaded images or webcam frames.
