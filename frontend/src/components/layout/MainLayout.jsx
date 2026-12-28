import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/live-detection': 'Live Camera Detection',
  '/image-detection': 'Image Face Detection',
  '/face-registration': 'Face Registration',
  '/face-verification': 'Face Verification',
  '/history': 'Detection History',
  '/reports': 'Analytics & Reports',
  '/profile': 'Profile',
  '/settings': 'Settings',
};

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const title = ROUTE_TITLES[pathname] || 'FaceVision';

  return (
    <div className="min-h-screen flex bg-[#F6F8F7] text-[#06231A]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
