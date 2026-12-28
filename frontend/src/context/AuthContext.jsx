import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  REFRESH_TOKEN_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
} from '../services/api.js';
import {
  changePassword as changePasswordApi,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  updateProfile as updateProfileApi,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event('facevision:logout'));
      setToken(null);
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('facevision:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('facevision:unauthorized', handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) {
      setLoading(false);
      return undefined;
    }

    fetchCurrentUser()
      .then((fetchedUser) => {
        if (active) setUser(fetchedUser);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (active) {
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const persistSession = useCallback((authData) => {
    if (authData?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, authData.token);
      setToken(authData.token);
    }
    if (authData?.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, authData.refreshToken);
    }
    if (authData?.user) {
      setUser(authData.user);
    }
  }, []);

  const register = useCallback(
    async (payload) => {
      const data = await registerUser(payload);
      persistSession(data);
      return data;
    },
    [persistSession]
  );

  const login = useCallback(
    async (payload) => {
      const data = await loginUser(payload);
      persistSession(data);
      return data;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    window.dispatchEvent(new Event('facevision:logout'));
    await logoutUser();
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const updated = await updateProfileApi(payload);
    setUser(updated);
    return updated;
  }, []);

  const changePassword = useCallback(async (payload) => {
    return changePasswordApi(payload);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      register,
      login,
      completeExternalLogin: persistSession,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, token, loading, register, login, persistSession, logout, updateProfile, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
