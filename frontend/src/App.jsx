import { AuthProvider } from './context/AuthContext.jsx';
import { DetectionProvider } from './context/DetectionContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <AuthProvider>
      <DetectionProvider>
        <AppRoutes />
      </DetectionProvider>
    </AuthProvider>
  );
}
