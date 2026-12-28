import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Video,
  Image as ImageIcon,
  History,
  FileBarChart2,
  UserCheck,
  ShieldCheck,
  User,
  Settings,
  ScanFace,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/live-detection', label: 'Live Detection', icon: Video },
  { to: '/image-detection', label: 'Image Detection', icon: ImageIcon },
  { to: '/face-registration', label: 'Face Registration', icon: UserCheck },
  { to: '/face-verification', label: 'Face Verification', icon: ShieldCheck },
  { to: '/history', label: 'Detection History', icon: History },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    onClose?.();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#031E16]/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 fv-emerald-silk border-r border-[#0B4A38] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg fv-gold-gradient flex items-center justify-center shadow-sm">
              <ScanFace className="w-5 h-5 text-[#04261C]" />
            </div>
            <div>
              <span className="font-semibold text-base tracking-tight text-white block leading-none">
                FaceVision
              </span>
              <span className="text-[11px] text-[#E5C158]">AI Face Detection</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden text-white/70 hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-white/10 text-[#E5C158] border border-[#D4AF37]/40 shadow-xs'
                    : 'text-emerald-100/75 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          {user && (
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">
                {user.name}
              </p>
              <p className="text-[11px] text-emerald-200/70 truncate">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#E5C158] hover:text-white hover:bg-white/10 border border-[#D4AF37]/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
