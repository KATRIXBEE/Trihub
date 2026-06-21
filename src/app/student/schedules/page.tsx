'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Schedule } from '@/lib/mockData';
import { CalendarCheck, AlertCircle, Clock, CalendarDays } from 'lucide-react';

export default function StudentSchedulesPage() {
  const { user, showToast } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSchedules() {
      if (!user?.studentProfile?.class_id) return;
      try {
        const { data, error } = await supabase
          .from('schedules')
          .select('*')
          .eq('class_id', user.studentProfile.class_id);

        if (error) {
          showToast(error.message, 'error');
        } else if (data) {
          // Sort chronologically by date
          const sorted = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          setSchedules(sorted);
        }
      } catch (err: any) {
        showToast(err.message || 'Error fetching schedules', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchSchedules();
  }, [user, showToast]);

  const getDaysLeft = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);

    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getBadgeStyle = (type: 'exam' | 'test' | 'deadline') => {
    switch (type) {
      case 'exam':
        return { label: 'Exam', bg: 'bg-rose-500/10 border-rose-500/20 text-rose-400' };
      case 'test':
        return { label: 'Class Test', bg: 'bg-amber-500/10 border-amber-500/20 text-amber-400' };
      case 'deadline':
        return { label: 'Submission', bg: 'bg-sky-500/10 border-sky-500/20 text-sky-400' };
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="space-y-4">
          <div className="h-24 bg-slate-800 rounded-2xl" />
          <div className="h-24 bg-slate-800 rounded-2xl" />
          <div className="h-24 bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Academic Schedules</h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">Upcoming exams, tests, and submission deadlines</p>
      </div>

      {schedules.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
          <CalendarCheck className="h-12 w-12 mx-auto text-slate-600 mb-3" />
          <p className="font-semibold text-sm">No upcoming dates scheduled</p>
          <p className="text-xs text-slate-600 mt-1">Check back later or view the notice board for updates.</p>
        </div>
      ) : (
        <div className="relative border-l border-slate-800 pl-6 ml-4 space-y-6">
          {schedules.map((sch) => {
            const daysLeft = getDaysLeft(sch.date);
            const { label, bg } = getBadgeStyle(sch.type);

            return (
              <div key={sch.id} className="relative group">
                {/* Bullet point indicator */}
                <div className={`absolute -left-[31px] top-1.5 h-4 w-4 rounded-full border-2 bg-slate-950 transition-all duration-300 ${
                  sch.type === 'exam'
                    ? 'border-rose-500 group-hover:bg-rose-500'
                    : sch.type === 'test'
                    ? 'border-amber-500 group-hover:bg-amber-500'
                    : 'border-sky-500 group-hover:bg-sky-500'
                }`} />

                {/* Timeline Card */}
                <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/60 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${bg}`}>
                        {label}
                      </span>
                      {daysLeft <= 3 && daysLeft >= 0 && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border bg-rose-600/10 border-rose-600/20 text-rose-400 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          <span>Urgent</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-white text-base md:text-lg tracking-tight">
                      {sch.title}
                    </h3>

                    <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                      <CalendarDays className="h-4 w-4 text-slate-500" />
                      <span>
                        {new Date(sch.date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Countdown tag */}
                  <div className="shrink-0 flex items-center gap-1.5 md:flex-col md:items-end">
                    <Clock className="h-4 w-4 text-slate-500 md:hidden" />
                    {daysLeft > 0 ? (
                      <>
                        <p className="text-xl font-extrabold text-white">{daysLeft}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                          Days Remaining
                        </p>
                      </>
                    ) : daysLeft === 0 ? (
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-lg">
                        Today
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-500 bg-slate-800/40 border border-slate-800/50 px-3 py-1 rounded-lg">
                        Passed
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
