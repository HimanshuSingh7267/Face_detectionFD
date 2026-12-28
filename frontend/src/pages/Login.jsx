import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ScanFace, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen fv-emerald-silk flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/35 bg-white shadow-2xl p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl fv-gold-gradient flex items-center justify-center mx-auto shadow-sm">
            <ScanFace className="w-6 h-6 text-[#04261C]" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#06231A]">
            Sign in to FaceVision
          </h1>
          <p className="text-xs text-[#4B635B]">
            Access your AI face detection dashboard
          </p>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError(null)} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-medium text-[#355248]">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#D4AF37]/30"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-xs font-medium text-[#355248]">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#D4AF37]/30"
            />
          </div>

          <Button type="submit" variant="primary" disabled={submitting} className="w-full">
            <LogIn className="w-4 h-4 text-[#E5C158]" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="text-center space-y-2 text-xs text-[#4B635B]">
          <p>
            <Link
              to="/face-login"
              className="text-[#B88A1E] hover:text-[#8F6A14] font-semibold"
            >
              Sign in with Face Verification
            </Link>
          </p>
          <p>
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-[#047857] hover:text-[#064E3B] font-semibold">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
