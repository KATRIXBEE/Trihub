'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Schedule, CollegeClass } from '@/lib/mockData';
import { CalendarCheck, Plus, Trash2, CalendarDays, Clock, Tag } from 'lucide-react';

export default function TeacherSchedulesPage() {
  const { user, showToast } = useAuth();

  // Data States
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [classes, setClasses] = useState<CollegeClass[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [showAddForm, setShowAddForm] = useState(false);
  const [formClass, setFormClass] = useState('');
  const [formType, setFormType] = useState<'exam' | 'test' | 'deadline'>('test');
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!user?.teacherProfile) return;
      try {
        const [schRes, clRes] = await Promise.all([
          supabase.from('schedules').select('*'),
          supabase.from('classes').select('*').in('id', user.teacherProfile.assigned_classes),
        ]);

        if (schRes.error) throw schRes.error;
        if (clRes.error) throw clRes.error;

        if (clRes.data) {
          setClasses(clRes.data);
          if (clRes.data.length > 0) {
            setFormClass(clRes.data[0].id);
          }
        }

        // Filter schedules for classes assigned to teacher
        if (schRes.data && user.teacherProfile.assigned_classes.length > 0) {
          const teacherSchedules = schRes.data.filter((s: any) =>
            user.teacherProfile!.assigned_classes.includes(s.class_id)
          );
          teacherSchedules.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
          setSchedules(teacherSchedules);
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading schedules', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user, showToast]);

  const handleSubmitSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formClass || !formTitle || !formDate) {
      showToast('Please fill in all fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('schedules')
        .insert({
          class_id: formClass,
          type: formType,
          title: formTitle,
          date: formDate,
        })
        .select()
        .single();

      if (error) {
        showToast(error.message, 'error');
      } else {
        const newSchedule: Schedule = {
          id: data?.id || Math.random().toString(),
          class_id: formClass,
          type: formType,
          title: formTitle,
          date: formDate,
        };

        setSchedules((prev) =>
          [...prev, newSchedule].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        );

        showToast('Academic event scheduled successfully!', 'success');
        
        // Reset form
        setFormTitle('');
        setFormDate('');
        setShowAddForm(false);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to schedule event', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm('Are you sure you want to cancel/delete this event?')) return;

    try {
      const { error } = await supabase
        .from('schedules')
        .delete()
        .eq('id', id);

      if (error) {
        showToast(error.message, 'error');
      } else {
        setSchedules((prev) => prev.filter((s) => s.id !== id));
        showToast('Schedule event removed successfully.', 'info');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete event', 'error');
    }
  };

  const getClassName = (classId: string) => {
    return classes.find((c) => c.id === classId)?.name || 'Unknown Class';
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
        <div className="h-48 bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Academic Schedules</h2>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">Manage exam dates, practical assessments, and project deadlines</p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl font-semibold text-xs transition-all duration-200 cursor-pointer shadow-md shadow-indigo-600/5"
        >
          <Plus className="h-4 w-4" />
          <span>Schedule New Date</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Schedules Timeline List */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Scheduled Dates Timeline</h3>

          {schedules.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
              <CalendarCheck className="h-12 w-12 mx-auto text-slate-600 mb-3" />
              <p className="font-semibold text-sm">No scheduled events found</p>
              <p className="text-xs text-slate-600 mt-1">Click "Schedule New Date" to announce your first assessment.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {schedules.map((sch) => {
                const { label, bg } = getBadgeStyle(sch.type);
                return (
                  <div
                    key={sch.id}
                    className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/60 transition-all duration-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${bg}`}>
                          {label}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                          {getClassName(sch.class_id)}
                        </span>
                      </div>

                      <h4 className="font-bold text-white text-sm md:text-base tracking-tight">{sch.title}</h4>

                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                        <CalendarDays className="h-4 w-4 text-slate-600" />
                        <span>
                          {new Date(sch.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteSchedule(sch.id)}
                      className="p-2 border border-slate-800 hover:border-rose-500/30 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl transition-all duration-200 cursor-pointer self-end sm:self-center"
                      title="Delete Event"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Schedule Creation Form Sidebar */}
        <div className="lg:col-span-1">
          {showAddForm && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-lg shadow-black/10">
              <div className="flex items-center gap-2 border-b border-slate-800/60 pb-3">
                <Tag className="h-5 w-5 text-indigo-400" />
                <h3 className="font-bold text-white text-sm">Schedule Event</h3>
              </div>

              <form onSubmit={handleSubmitSchedule} className="space-y-4">
                {/* Class selector */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Target Class
                  </label>
                  <select
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Event Type selector */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Event Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                  >
                    <option value="test">Class Unit Test</option>
                    <option value="exam">Semester Examination</option>
                    <option value="deadline">Submission Deadline</option>
                  </select>
                </div>

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Event Title
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Unit Test - Java"
                    required
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200"
                  />
                </div>

                {/* Date */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Date
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="flex-1 py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl font-semibold text-xs transition-all duration-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer shadow-md shadow-indigo-600/5"
                  >
                    {submitting ? (
                      <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <span>Schedule</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
