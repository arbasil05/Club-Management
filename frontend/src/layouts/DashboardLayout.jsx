import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import {
  LayoutDashboard,
  Users,
  Calendar,
  CheckSquare,
  Bell,
  Award,
  User,
  UserCheck,
  Contact,
  BarChart3,
  LogOut,
  Menu,
  X,
  Compass
} from 'lucide-react';

const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Define navigation lists based on role
  const studentNav = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Clubs', path: '/clubs', icon: Compass },
    { name: 'Events', path: '/events', icon: Calendar },
    { name: 'Attendance', path: '/attendance', icon: CheckSquare },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Credits', path: '/credits', icon: Award },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const headNav = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Join Requests', path: '/join-requests', icon: UserCheck },
    { name: 'Members', path: '/members', icon: Users },
    { name: 'Events', path: '/events', icon: Calendar },
    { name: 'Attendance', path: '/attendance-approval', icon: CheckSquare },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const navItems = user?.role === 'head' ? headNav : studentNav;

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col md:flex-row font-linear-text">

      {/* Mobile Top Bar */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-surface-1 border-b border-hairline sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center font-semibold text-on-primary text-sm">M</div>
          <span className="font-semibold text-[15px] tracking-tight font-linear-display text-ink">MCC Clubs</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 rounded-md hover:bg-surface-2 text-ink-subtle"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-56 bg-surface-1 border-r border-hairline flex flex-col
        transition-transform duration-200 md:translate-x-0 md:sticky md:top-0 md:h-screen shrink-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>

        {/* Logo */}
        <div className="hidden md:flex items-center gap-2.5 px-5 py-4 border-b border-hairline">
          <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center font-semibold text-on-primary text-base">M</div>
          <div className="flex flex-col">
            <span className="font-semibold text-[14px] tracking-tight font-linear-display leading-tight">MCC Clubs</span>
            <span className="text-[11px] text-ink-tertiary">{user?.role === 'head' ? 'Administration' : 'Student Portal'}</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 mt-3 px-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`
                  flex items-center gap-2.5 px-2.5 py-[7px] text-[13px] font-medium rounded-md transition-colors duration-150
                  ${isActive
                    ? 'bg-surface-2 text-ink'
                    : 'text-ink-subtle hover:bg-surface-2/60 hover:text-ink-muted'}
                `}
              >
                <Icon size={16} className={isActive ? 'text-primary' : 'text-ink-tertiary'} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* User + Logout */}
        <div className="p-3 border-t border-hairline">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-8 h-8 rounded-full bg-surface-3 border border-hairline flex items-center justify-center font-semibold text-[12px] text-primary font-linear-display uppercase shrink-0">
              {user?.name?.[0] || 'S'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium truncate leading-tight">{user?.name}</p>
              <p className="text-[11px] text-ink-tertiary truncate">{user?.reg_no}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-md text-ink-tertiary hover:text-ink hover:bg-surface-2 transition-colors shrink-0"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Main content */}
      <main className="flex-1 overflow-y-auto px-5 py-6 md:px-8 md:py-7 max-w-7xl mx-auto w-full">
        {children}
      </main>

    </div>
  );
};

export default DashboardLayout;
