import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute.jsx';
import MainLayout from '../components/layout/MainLayout.jsx';
import Loader from '../components/common/Loader.jsx';

const Dashboard = lazy(() => import('../pages/Dashboard.jsx'));
const LiveDetection = lazy(() => import('../pages/LiveDetection.jsx'));
const ImageDetection = lazy(() => import('../pages/ImageDetection.jsx'));
const FaceRegistration = lazy(() => import('../pages/FaceRegistration.jsx'));
const FaceVerification = lazy(() => import('../pages/FaceVerification.jsx'));
const FaceLogin = lazy(() => import('../pages/FaceLogin.jsx'));
const DetectionHistory = lazy(() => import('../pages/DetectionHistory.jsx'));
const Reports = lazy(() => import('../pages/Reports.jsx'));
const Profile = lazy(() => import('../pages/Profile.jsx'));
const Settings = lazy(() => import('../pages/Settings.jsx'));
const Login = lazy(() => import('../pages/Login.jsx'));
const Register = lazy(() => import('../pages/Register.jsx'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.jsx'));

function PageFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <Loader label="Loading view..." />
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/face-login" element={<FaceLogin />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live-detection" element={<LiveDetection />} />
            <Route path="/image-detection" element={<ImageDetection />} />
            <Route path="/face-registration" element={<FaceRegistration />} />
            <Route path="/face-verification" element={<FaceVerification />} />
            <Route path="/history" element={<DetectionHistory />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
