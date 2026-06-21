'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { TimetableEntry, CollegeClass } from '@/lib/mockData';
import { Clock, Calendar } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const PERIOD_TIMES = [
  { period: 1, time: '09:00 AM - 10:00 AM' },
  { period: 2, time: '10:00 AM - 11:00 AM' },
  { period: 3, time: '11:00 AM - 12:00 PM' },
  { period: 4, time: '12:00 PM - 01:00 PM' },
  { period: 5, time: '02:00 PM - 03:00 PM' },
  { period: 6, time: '03:00 PM - 04:00 PM' },
  { period: 7, time: '04:00 PM - 05:00 PM' },
  { period: 8, time: '05:00 PM - 06:00 PM' },
];

export default function TeacherTimetablePage() {
  const { user, showToast } = useAuth();
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [classes, setClasses] = useState<CollegeClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDay, setCurrentDay] = useState<string>('');

  useEffect(() => {
    const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    setCurrentDay(day);

    async function fetchTimetableAndClasses() {
      if (!user?.teacherProfile?.id) return;
      try {
        const [ttRes, clRes] = await Promise.all([
          supabase.from('timetable').select('*').eq('teacher_id', user.teacherProfile.id),
          supabase.from('classes').select('*'),
        ]);

        if (ttRes.error) throw ttRes.error;
        if (clRes.error) throw clRes.error;

        if (ttRes.data) setTimetable(ttRes.data);
        if (clRes.data) setClasses(clRes.data);
      } catch (err: any) {
        showToast(err.message || 'Error fetching timetable', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchTimetableAndClasses();
  }, [user, showToast]);

  const getClassName = (classId: string) => {
    const cls = classes.find((c) => c.id === classId);
    return cls ? cls.name : 'Unknown Class';
  };

  const getEntry = (day: string, period: number) => {
    return timetable.find((entry) => entry.day === day && entry.period === period);
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="h-96 bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Teaching Schedule</h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">
          Your personal assigned weekly lecture grids. Highlights denote lectures held today.
        </p>
      </div>

      {/* Timetable Desktop Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left min-w-[800px]">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800">
                <th className="p-4 text-xs font-bold uppercase tracking-wider text-slate-500 w-[180px]">Time Slot</th>
                {DAYS.map((day) => (
                  <th
                    key={day}
                    className={`p-4 text-xs font-bold uppercase tracking-wider text-center ${
                      currentDay === day ? 'text-indigo-400 bg-indigo-500/5' : 'text-slate-500'
                    }`}
                  >
                    {day}
                    {currentDay === day && (
                      <span className="block text-[9px] text-indigo-500/80 font-bold uppercase tracking-wider mt-0.5">
                        (Today)
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIOD_TIMES.map(({ period, time }, idx) => (
                <React.Fragment key={period}>
                  {/* Recess Break Row */}
                  {period === 5 && (
                    <tr className="bg-slate-950/40 border-y border-slate-800/80">
                      <td className="p-3 text-xs font-semibold text-slate-500 italic">01:00 PM - 02:00 PM</td>
                      <td colSpan={6} className="p-3 text-xs font-bold text-slate-500 text-center tracking-widest uppercase">
                        Lunch Recess / Break
                      </td>
                    </tr>
                  )}

                  <tr className="border-b border-slate-800/50 hover:bg-slate-900/40 transition-colors">
                    <td className="p-4 text-xs font-semibold text-slate-400 flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                      <span>{time}</span>
                    </td>
                    
                    {DAYS.map((day) => {
                      const entry = getEntry(day, period);
                      const isToday = currentDay === day;
                      return (
                        <td
                          key={`${day}-${period}`}
                          className={`p-3 text-center border-l border-slate-800/40 relative ${
                            isToday ? 'bg-indigo-500/[0.02]' : ''
                          }`}
                        >
                          {entry ? (
                            <div
                              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center transition-all duration-300 ${
                                isToday
                                  ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 shadow-sm shadow-indigo-500/5'
                                  : 'bg-slate-950/30 border-slate-800/60 text-slate-300'
                              }`}
                            >
                              <span className="font-bold text-xs">{entry.subject}</span>
                              <span className="text-[9px] text-slate-400 font-medium mt-1 truncate max-w-[100px]">
                                {getClassName(entry.class_id)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-600 font-medium">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info card */}
      <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-4 flex items-start gap-3">
        <Calendar className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-slate-300">Timetable Administration</p>
          <p className="text-[11px] text-slate-500">
            Assigned lecture schedules are provisioned by class coordinators. If you need proxy switches or schedule modifications, please contact the department head.
          </p>
        </div>
      </div>
    </div>
  );
}
