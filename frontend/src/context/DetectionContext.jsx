import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from './AuthContext.jsx';
import {
  clearAllDetections,
  fetchDetections,
  saveLiveSessionApi,
} from '../services/historyService.js';

const DEMO_DAILY_ACTIVITY = [
  { day: 'Mon', sessions: 4, faces: 9 },
  { day: 'Tue', sessions: 6, faces: 14 },
  { day: 'Wed', sessions: 5, faces: 11 },
  { day: 'Thu', sessions: 8, faces: 19 },
  { day: 'Fri', sessions: 7, faces: 16 },
  { day: 'Sat', sessions: 3, faces: 6 },
  { day: 'Sun', sessions: 4, faces: 8 },
];

const EMPTY_STATS = {
  totalSessions: 0,
  totalFaces: 0,
  avgFaces: 0,
  lastDetectionTime: null,
};

const DetectionContext = createContext(null);

export function DetectionProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.5);
  const [frameIntervalMs, setFrameIntervalMs] = useState(250);

  const refreshHistory = useCallback(async () => {
    if (!isAuthenticated) {
      setSessions([]);
      setStats(EMPTY_STATS);
      return;
    }
    try {
      const data = await fetchDetections({ page: 1, limit: 10 });
      setSessions(data?.items || []);
      setStats(data?.summary || EMPTY_STATS);
    } catch {
      // Keep existing state if backend/DB is temporarily unreachable
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  const saveLiveSession = useCallback(
    async (payload) => {
      if (!isAuthenticated) return null;
      try {
        const saved = await saveLiveSessionApi(payload);
        await refreshHistory();
        return saved;
      } catch {
        return null;
      }
    },
    [isAuthenticated, refreshHistory]
  );

  const clearSessions = useCallback(async () => {
    if (!isAuthenticated) return;
    await clearAllDetections();
    await refreshHistory();
  }, [isAuthenticated, refreshHistory]);

  const value = useMemo(
    () => ({
      sessions,
      stats,
      dailyActivity: DEMO_DAILY_ACTIVITY,
      confidenceThreshold,
      setConfidenceThreshold,
      frameIntervalMs,
      setFrameIntervalMs,
      refreshHistory,
      saveLiveSession,
      clearSessions,
    }),
    [
      sessions,
      stats,
      confidenceThreshold,
      frameIntervalMs,
      refreshHistory,
      saveLiveSession,
      clearSessions,
    ]
  );

  return (
    <DetectionContext.Provider value={value}>
      {children}
    </DetectionContext.Provider>
  );
}

export function useDetectionContext() {
  const ctx = useContext(DetectionContext);
  if (!ctx) {
    throw new Error('useDetectionContext must be used inside DetectionProvider.');
  }
  return ctx;
}
