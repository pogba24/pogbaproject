import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  ClipboardCheck,
  CalendarDays,
  LogOut,
  Menu,
  X,
  Globe
} from 'lucide-react';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'fr' : 'en';
    i18n.changeLanguage(newLang);
  };

  const navigation = [
    { name: t('dashboard'), href: '/', icon: LayoutDashboard },
    { name: t('programs'), href: '/programs', icon: BookOpen },
    { name: t('modules'), href: '/modules', icon: GraduationCap },
    { name: t('learners'), href: '/learners', icon: Users },
    { name: t('grades'), href: '/grades', icon: ClipboardCheck },
    { name: t('attendance'), href: '/attendance', icon: CalendarDays },
    { name: t('sessions'), href: '/sessions', icon: CalendarDays },
  ];

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#E4E4E7] transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}
        data-testid="sidebar"
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-[#E4E4E7]">
            <h1 className="text-2xl font-semibold tracking-tighter text-[#002FA7]" data-testid="app-logo">
              JEMIMA
            </h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden"
              data-testid="close-sidebar-btn"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" data-testid="sidebar-nav">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  data-testid={`sidebar-nav-${item.name.toLowerCase()}`}
                  className={`flex items-center px-4 py-3 text-sm font-medium rounded-sm transition-colors ${
                    isActive
                      ? 'bg-[#002FA7] text-white'
                      : 'text-[#09090B] hover:bg-[#F4F4F5]'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="w-5 h-5 mr-3" strokeWidth={1.5} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User info */}
          <div className="p-4 border-t border-[#E4E4E7]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#09090B] truncate" data-testid="user-name">
                  {user?.name}
                </p>
                <p className="text-xs text-[#71717A] truncate" data-testid="user-role">
                  {t(user?.role)}
                </p>
              </div>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              size="sm"
              className="w-full"
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4 mr-2" />
              {t('logout')}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-[#E4E4E7] flex items-center justify-between px-4 lg:px-8">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden"
            data-testid="open-sidebar-btn"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex-1"></div>
          <Button
            onClick={toggleLanguage}
            variant="ghost"
            size="sm"
            data-testid="language-toggle-btn"
          >
            <Globe className="w-4 h-4 mr-2" />
            {i18n.language.toUpperCase()}
          </Button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
    </div>
  );
};

export default DashboardLayout;