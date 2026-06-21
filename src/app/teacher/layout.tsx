'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  Clock,
  Award,
  CalendarCheck,
  Trophy,
  Users,
  Megaphone,
  LogOut,
  Menu,
  X,
  User as UserIcon,
  GraduationCap
} from 'lucide-react';

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { name: 'Dashboard', href: '/teacher/dashboard', icon: LayoutDashboard },
  { name: 'Attendance', href: '/teacher/attendance', icon: ClipboardList },
  { name: 'Timetable', href: '/teacher/timetable', icon: Clock },
  { name: 'Results', href: '/teacher/results', icon: Award },
  { name: 'Schedules', href: '/teacher/schedules', icon: CalendarCheck },
  { name: 'Competitions', href: '/teacher/competitions', icon: Trophy },
  { name: 'Student Progress', href: '/teacher/progress', icon: Users },
  { name: 'Notices', href: '/teacher/notices', icon: Megaphone },
];

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Role Protection Guard
  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (user.role !== 'teacher') {
        router.replace('/student/dashboard');
      }
    }
  }, [user, loading, router]);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  if (loading || !user || user.role !== 'teacher') {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="inline-flex items-center justify-center p-4 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 animate-pulse">
            <GraduationCap className="h-12 w-12" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold">TriHub Secure Guard</h1>
            <p className="text-sm text-slate-400">Verifying security clearances...</p>
          </div>
          <div className="h-1 w-24 bg-slate-800 rounded-full overflow-hidden mt-1">
            <div className="h-full bg-indigo-500 rounded-full animate-[loading-bar_1.2s_infinite_ease-in-out]" style={{ width: '100%' }} />
          </div>
        </div>
        <style jsx global>{`
          @keyframes loading-bar {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(0%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
      </div>
    );
  }

  const activeItem = SIDEBAR_ITEMS.find(item => pathname === item.href) || SIDEBAR_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* 1. Mobile Top Navigation Bar */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800/80 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-indigo-400" />
          <span className="font-bold text-lg tracking-tight text-white">TriHub</span>
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            Teacher
          </span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </header>

      {/* 2. Sidebar Navigation (Desktop) / Mobile Drawer */}
      <aside
        className={`fixed md:sticky top-0 bottom-0 left-0 z-50 md:z-30 w-64 bg-slate-900 border-r border-slate-800/80 flex flex-col justify-between transition-transform duration-300 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${mobileMenuOpen ? 'h-full' : ''}`}
      >
        <div className="flex flex-col overflow-y-auto flex-1">
          {/* Sidebar Brand Header */}
          <div className="hidden md:flex items-center gap-2 px-6 py-5 border-b border-slate-800/60 shrink-0">
            <div className="p-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight text-white">TriHub</span>
              <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-400">
                Teacher Portal
              </span>
            </div>
          </div>

          <div className="px-4 py-4 border-b border-slate-800/40 bg-slate-950/20 shrink-0">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl overflow-hidden bg-slate-800 flex items-center justify-center text-indigo-400 border border-slate-700/50 shrink-0">
                {user.photo_url ? (
                  <img src={user.photo_url} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <UserIcon className="h-5 w-5" />
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-sm text-white truncate">{user.full_name}</span>
                <span className="text-xs text-slate-500 truncate">{user.email}</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logout Action Bar */}
        <div className="p-3 border-t border-slate-800/60 shrink-0">
          <button
            onClick={() => {
              if (confirm('Are you sure you want to log out?')) {
                logout();
              }
            }}
            className="w-full flex items-center gap-3.5 px-4 py-3 text-slate-400 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Backdrop for Mobile Sidebar */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
        />
      )}

      {/* 3. Main Dashboard Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Header */}
        <header className="hidden md:flex items-center justify-between px-8 py-5 border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">{activeItem.name}</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Logged In As</p>
              <p className="text-sm font-semibold text-slate-300">
                {user.full_name}
              </p>
            </div>
            <div className="h-8 w-px bg-slate-800" />
            <div className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700/50">
              Assigned Classes: {user.teacherProfile?.assigned_classes?.length || 0}
            </div>
          </div>
        </header>

        {/* Portal Pages Router Content */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
