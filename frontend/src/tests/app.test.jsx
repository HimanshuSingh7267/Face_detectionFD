import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import FaceBoundingBox from '../components/camera/FaceBoundingBox.jsx';
import DetectionResult from '../components/image/DetectionResult.jsx';
import { getRangeForPreset } from '../utils/dateRange.js';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    isAuthenticated: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

import ProtectedRoute from '../components/auth/ProtectedRoute.jsx';
import Login from '../pages/Login.jsx';

describe('FaceVision Frontend QA Suite', () => {
  it('redirects unauthenticated users from ProtectedRoute to /login', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<div>Protected Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Protected Dashboard')).not.toBeInTheDocument();
  });

  it('renders Login page with password form and Face Verification link', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    expect(screen.getByText('Sign in to FaceVision')).toBeInTheDocument();
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByText('Sign in with Face Verification')).toHaveAttribute(
      'href',
      '/face-login'
    );
  });

  it('renders SVG face bounding boxes with confidence percentages', () => {
    render(
      <FaceBoundingBox
        faces={[{ faceId: 1, x: 20, y: 30, width: 100, height: 120, confidence: 0.94 }]}
        sourceWidth={640}
        sourceHeight={480}
      />
    );

    expect(screen.getByLabelText('Detected face bounding boxes')).toBeInTheDocument();
    expect(screen.getByText('Face 1 · 94%')).toBeInTheDocument();
  });

  it('renders DetectionResult summary and handles zero-face state', () => {
    render(
      <DetectionResult
        result={{
          faceCount: 0,
          imageWidth: 512,
          imageHeight: 512,
          processingTime: 12,
          faces: [],
        }}
      />
    );

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('512 × 512')).toBeInTheDocument();
    expect(
      screen.getByText('No human faces were detected in this image.')
    ).toBeInTheDocument();
  });

  it('validates custom date ranges and rejects inverted ranges', () => {
    const valid = getRangeForPreset('last7');
    expect(valid.error).toBeNull();
    expect(valid.interval).toBe('day');

    const inverted = getRangeForPreset('custom', '2026-12-20', '2026-12-01');
    expect(inverted.error).toBe('Start date cannot be after end date.');
  });
});
