'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Attendance } from '@/lib/mockData';
import { CalendarDays, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

export default function StudentAttendancePage() {
  const { user, showToast } = useAuth();
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>('All');

  useEffect(() => {
    async function fetchAttendance() {
      if (!user?.studentProfile?.id) return;
      try {
        const { data, error } = await supabase
          .from('attendance')
          .select('*')
          .eq('student_id', user.studentProfile.id);

        if (error) {
          showToast(error.message, 'error');
        } else if (data) {
          setAttendance(data);
        }
      } catch (err: any) {
        showToast(err.message || 'Error fetching attendance', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchAttendance();
  }, [user, showToast]);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-slate-800 rounded-2xl" />
          <div className="h-32 bg-slate-800 rounded-2xl" />
          <div className="h-32 bg-slate-800 rounded-2xl" />
        </div>
        <div className="h-96 bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  // Get list of unique subjects
  const subjects = ['All', ...Array.from(new Set(attendance.map((a) => a.subject)))];

  // Filter attendance based on selection
  const filteredAttendance = selectedSubject === 'All'
    ? attendance
    : attendance.filter((a) => a.subject === selectedSubject);

  // Group by subject to calculate percentages
  const subjectStats = Array.from(new Set(attendance.map(a => a.subject))).map(subj => {
    const list = attendance.filter(a => a.subject === subj);
    const present = list.filter(a => a.status === 'present').length;
    const total = list.length;
    const pct = total > 0 ? (present / total) * 100 : 0;
    return { subject: subj, present, total, pct };
  });

  const totalClasses = filteredAttendance.length;
  const presentClasses = filteredAttendance.filter((a) => a.status === 'present').length;
  const absentClasses = totalClasses - presentClasses;
  const attendanceRate = totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 0;

  // Render calendar grid helper for June 2026
  // June 2026 starts on a Monday (index 1), has 30 days.
  const renderCalendar = () => {
    const totalDays = 30;
    const startDayOfWeek = 1; // Monday
    const days = [];

    // Empty cells before Monday
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="h-10 md:h-12 border border-slate-800/40 bg-slate-900/10" />);
    }

    for (let d = 1; d <= totalDays; d++) {
      const dateString = `2026-06-${d.toString().padStart(2, '0')}`;
      // Find all attendance records on this date (filtered by selected subject)
      const dayRecords = filteredAttendance.filter(a => a.date === dateString);
      
      let statusClass = 'border-slate-800 text-slate-400 hover:bg-slate-800/20';
      let icon = null;

      if (dayRecords.length > 0) {
        const hasAbsent = dayRecords.some(r => r.status === 'absent');
        if (hasAbsent) {
          statusClass = 'bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold';
          icon = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-rose-500" />;
        } else {
          statusClass = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold';
          icon = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />;
        }
      }

      days.push(
        <div
          key={`day-${d}`}
          className={`relative h-10 md:h-12 border flex items-center justify-center text-xs md:text-sm font-semibold rounded-lg transition-all duration-200 ${statusClass}`}
          title={dayRecords.map(r => `${r.subject}: ${r.status}`).join('\n')}
        >
          <span>{d}</span>
          {icon}
        </div>
      );
    }

    return days;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Attendance Record</h2>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">Filter by subject to view details</p>
        </div>

        {/* Filter Dropdown */}
        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="bg-slate-900 border border-slate-800 text-slate-200 px-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all duration-200"
        >
          {subjects.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">Overall Rate</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{attendanceRate.toFixed(1)}%</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              attendanceRate >= 75 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
            }`}>
              {attendanceRate >= 75 ? 'On Track' : 'Low'}
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">Lectures Attended</span>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-emerald-400" />
            <span className="text-3xl font-extrabold text-white">{presentClasses}</span>
            <span className="text-xs text-slate-500 font-medium">/ {totalClasses}</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">Lectures Missed</span>
          <div className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-rose-400" />
            <span className="text-3xl font-extrabold text-white">{absentClasses}</span>
            <span className="text-xs text-slate-500 font-medium">/ {totalClasses}</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex items-center gap-3">
          {attendanceRate < 75 ? (
            <>
              <div className="p-2.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-rose-400 uppercase tracking-wide">Deberment Risk</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Attendance is below 75% threshold limit.</p>
              </div>
            </>
          ) : (
            <>
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl">
                <CheckCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-400 uppercase tracking-wide">Safe Standing</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Complies with campus attendance guidelines.</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Grid of subject lists + Calendar Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Subject-wise Cards */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Subject Breakdown</h3>
          <div className="space-y-3">
            {subjectStats.map((stat) => (
              <div
                key={stat.subject}
                onClick={() => setSelectedSubject(stat.subject)}
                className={`bg-slate-900 border p-4 rounded-xl cursor-pointer transition-all duration-200 hover:border-sky-500/30 ${
                  selectedSubject === stat.subject ? 'border-sky-500 bg-sky-500/5' : 'border-slate-800/80'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-semibold text-sm text-white truncate max-w-[180px]">{stat.subject}</span>
                  <span className={`text-xs font-bold ${stat.pct >= 75 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {stat.pct.toFixed(0)}%
                  </span>
                </div>
                {/* Micro Progress Bar */}
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${stat.pct >= 75 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                    style={{ width: `${stat.pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 mt-2 font-medium">
                  <span>Conducted: {stat.total}</span>
                  <span>Attended: {stat.present}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* June 2026 Calendar view */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-800/60 pb-3">
            <CalendarDays className="h-5 w-5 text-sky-400" />
            <h3 className="font-bold text-white">Attendance Calendar — June 2026</h3>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-1">
            {renderCalendar()}
          </div>

          <div className="flex gap-4 mt-6 text-xs text-slate-500 justify-end border-t border-slate-800/40 pt-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/20 border border-emerald-500/30" />
              <span>Present</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/20 border border-rose-500/30" />
              <span>Absent</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-800 border border-slate-800/40" />
              <span>No Class</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
