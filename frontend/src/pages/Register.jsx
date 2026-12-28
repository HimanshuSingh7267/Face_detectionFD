import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ScanFace, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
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
            Create FaceVision Account
          </h1>
          <p className="text-xs text-[#4B635B]">
            Register to access live &amp; image face detection
          </p>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError(null)} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="text-xs font-medium text-[#355248]">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Test User"
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#D4AF37]/30"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="text-xs font-medium text-[#355248]">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#D4AF37]/30"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="text-xs font-medium text-[#355248]">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, upper, lower & number"
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#D4AF37]/30"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-confirm" className="text-xs font-medium text-[#355248]">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B] focus:ring-2 focus:ring-[#D4AF37]/30"
            />
          </div>

          <Button type="submit" variant="primary" disabled={submitting} className="w-full">
            <UserPlus className="w-4 h-4 text-[#E5C158]" />
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-[#4B635B]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#047857] hover:text-[#064E3B] font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
