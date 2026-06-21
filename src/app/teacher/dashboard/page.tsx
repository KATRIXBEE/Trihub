'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { LayoutDashboard, ClipboardList, Clock, Award, Megaphone } from 'lucide-react';

export default function TeacherDashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-6 md:p-8 shadow-xl shadow-indigo-500/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-12 translate-x-12" />
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-1">
          Welcome back, {user?.full_name}!
        </h2>
        <p className="text-indigo-100 text-sm md:text-base">
          Manage your lectures, grade student assessments, and broadcast class announcements.
        </p>
      </div>

      {/* Grid of quick summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Classes Today */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-indigo-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Classes Today</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">3 Lectures</p>
          <p className="text-xs text-indigo-400 mt-1 font-medium">Next: Web Tech at 10:00 AM</p>
        </div>

        {/* Pending Attendance */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-indigo-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Attendance</span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">1 Class</p>
          <p className="text-xs text-rose-400 mt-1 font-medium">⚠ Mark for TY Computer Eng.</p>
        </div>

        {/* Pending Result Entries */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-indigo-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Grading</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">2 Subjects</p>
          <p className="text-xs text-amber-400 mt-1 font-medium">Internal Unit Test marks due</p>
        </div>

        {/* Active Broadcasts */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-indigo-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Notices</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Megaphone className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">2 Notices</p>
          <p className="text-xs text-slate-400 mt-1 font-medium">Visible on student boards</p>
        </div>
      </div>

      {/* Main dashboard content sections */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">
        <div className="flex flex-col items-center justify-center text-center py-12">
          <div className="p-4 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-4 animate-pulse">
            <LayoutDashboard className="h-10 w-10" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Teacher Admin Center</h2>
          <p className="text-slate-400 max-w-md mb-6">
            This workspace shell is initialized. The detailed teacher modules are being constructed for Phase 4.
          </p>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            Phase 2 Shell Active
          </span>
        </div>
      </div>
    </div>
  );
}
