import { useEffect, useState } from 'react';
import { User, ShieldCheck, Save, KeyRound, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function Profile() {
  const { user, updateProfile, changePassword } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [profileImage, setProfileImage] = useState(user?.profileImage || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);
  const [profileError, setProfileError] = useState(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState(null);
  const [pwError, setPwError] = useState(null);

  useEffect(() => {
    setName(user?.name || '');
    setProfileImage(user?.profileImage || '');
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError(null);
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      await updateProfile({ name, profileImage });
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError(null);
    setPwMsg(null);

    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    setPwSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg('Password changed successfully.');
    } catch (err) {
      setPwError(err.message || 'Failed to change password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#06231A]">Account Profile</h2>
        <p className="text-sm text-[#4B635B]">
          Manage your account details and security credentials
        </p>
      </div>

      <div className="rounded-xl border border-[#D4AF37]/35 fv-emerald-silk text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full fv-gold-gradient flex items-center justify-center overflow-hidden shadow-xs">
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-7 h-7 text-[#04261C]" />
            )}
          </div>
          <div>
            <p className="text-base font-semibold text-white">{user?.name}</p>
            <p className="text-xs text-emerald-100/80">{user?.email}</p>
            <div className="inline-flex items-center gap-1.5 mt-1.5 text-xs text-[#E5C158]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="capitalize">Role: {user?.role || 'user'}</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-emerald-100/80 space-y-1">
          <p>
            Last login:{' '}
            <span className="text-white font-medium">
              {user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Current session'}
            </span>
          </p>
          <p>
            Joined:{' '}
            <span className="text-white font-medium">
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
            </span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleProfileSubmit}
          className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-4 shadow-xs"
        >
          <h3 className="text-sm font-semibold text-[#06231A]">Update Profile</h3>

          <ErrorMessage message={profileError} onDismiss={() => setProfileError(null)} />
          {profileMsg && (
            <div className="flex items-center gap-2 text-xs text-[#047857] bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{profileMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="text-xs font-medium text-[#355248]">
              Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-img" className="text-xs font-medium text-[#355248]">
              Profile Image URL (optional)
            </label>
            <input
              id="profile-img"
              type="text"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <Button type="submit" variant="primary" size="sm" disabled={profileSaving}>
            <Save className="w-4 h-4 text-[#E5C158]" />
            {profileSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>

        <form
          onSubmit={handlePasswordSubmit}
          className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-4 shadow-xs"
        >
          <h3 className="text-sm font-semibold text-[#06231A]">Change Password</h3>

          <ErrorMessage message={pwError} onDismiss={() => setPwError(null)} />
          {pwMsg && (
            <div className="flex items-center gap-2 text-xs text-[#047857] bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{pwMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="curr-pw" className="text-xs font-medium text-[#355248]">
              Current Password
            </label>
            <input
              id="curr-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="new-pw" className="text-xs font-medium text-[#355248]">
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="conf-pw" className="text-xs font-medium text-[#355248]">
              Confirm New Password
            </label>
            <input
              id="conf-pw"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <Button type="submit" variant="gold" size="sm" disabled={pwSaving}>
            <KeyRound className="w-4 h-4" />
            {pwSaving ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>
    </div>
  );
}
