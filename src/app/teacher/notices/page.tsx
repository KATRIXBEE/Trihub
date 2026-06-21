'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Notice, CollegeClass } from '@/lib/mockData';
import { Megaphone, Plus, Trash2, CalendarDays, Users, Send } from 'lucide-react';

export default function TeacherNoticesPage() {
  const { user, showToast } = useAuth();

  // Data States
  const [notices, setNotices] = useState<Notice[]>([]);
  const [classes, setClasses] = useState<CollegeClass[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [showAddForm, setShowAddForm] = useState(false);
  const [formVisibleTo, setFormVisibleTo] = useState('all');
  const [formTitle, setFormTitle] = useState('');
  const [formBody, setFormBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!user?.teacherProfile) return;
      try {
        const [notRes, clRes] = await Promise.all([
          supabase.from('notices').select('*'),
          supabase.from('classes').select('*').in('id', user.teacherProfile.assigned_classes),
        ]);

        if (notRes.error) throw notRes.error;
        if (clRes.error) throw clRes.error;

        if (clRes.data) {
          setClasses(clRes.data);
        }

        // Filter notices posted by this teacher
        if (notRes.data) {
          const teacherNotices = notRes.data.filter((n: any) => n.posted_by === user!.id);
          // Sort newest first
          teacherNotices.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          setNotices(teacherNotices);
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading notices', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user, showToast]);

  const handleSubmitNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formBody || !formVisibleTo) {
      showToast('Please fill in all fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('notices')
        .insert({
          posted_by: user!.id,
          title: formTitle,
          body: formBody,
          visible_to: formVisibleTo,
        })
        .select()
        .single();

      if (error) {
        showToast(error.message, 'error');
      } else {
        const newNotice: Notice = {
          id: data?.id || Math.random().toString(),
          posted_by: user!.id,
          title: formTitle,
          body: formBody,
          visible_to: formVisibleTo,
          created_at: new Date().toISOString(),
        };

        setNotices((prev) => [newNotice, ...prev]);
        showToast('Announcement broadcasted successfully!', 'success');
        
        // Reset form
        setFormTitle('');
        setFormBody('');
        setShowAddForm(false);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to publish notice', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    if (!confirm('Are you sure you want to delete this notice?')) return;

    try {
      const { error } = await supabase
        .from('notices')
        .delete()
        .eq('id', id);

      if (error) {
        showToast(error.message, 'error');
      } else {
        setNotices((prev) => prev.filter((n) => n.id !== id));
        showToast('Notice announcement removed.', 'info');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete notice', 'error');
    }
  };

  const getVisibleToText = (visibleTo: string) => {
    if (visibleTo === 'all') return 'All Students';
    return classes.find((c) => c.id === visibleTo)?.name || 'Classroom Aud.';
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Notices Publisher</h2>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">Broadcast class news and announcements to the student body</p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl font-semibold text-xs transition-all duration-200 cursor-pointer shadow-md shadow-indigo-600/5"
        >
          <Plus className="h-4 w-4" />
          <span>Publish Notice</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notices Timeline List */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Your Past Broadcasts</h3>

          {notices.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
              <Megaphone className="h-12 w-12 mx-auto text-slate-600 mb-3" />
              <p className="font-semibold text-sm">No announcements published</p>
              <p className="text-xs text-slate-600 mt-1">Publish a notice to notify students on their portal dashboards.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {notices.map((not) => (
                <div
                  key={not.id}
                  className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 md:p-6 hover:border-slate-700/60 transition-all duration-300 space-y-4"
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-indigo-500/20 bg-indigo-500/10 text-indigo-400 flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>{getVisibleToText(not.visible_to)}</span>
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          <span>{new Date(not.created_at).toLocaleDateString()}</span>
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-base md:text-lg tracking-tight pt-1">
                        {not.title}
                      </h4>
                    </div>

                    <button
                      onClick={() => handleDeleteNotice(not.id)}
                      className="p-2 border border-slate-800 hover:border-rose-500/30 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl transition-all duration-200 cursor-pointer shrink-0"
                      title="Delete Announcement"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs md:text-sm text-slate-400 leading-relaxed whitespace-pre-wrap">
                    {not.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notice Creation Form Sidebar */}
        <div className="lg:col-span-1">
          {showAddForm && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-lg shadow-black/10">
              <div className="flex items-center gap-2 border-b border-slate-800/60 pb-3">
                <Megaphone className="h-5 w-5 text-indigo-400" />
                <h3 className="font-bold text-white text-sm">Compose Notice</h3>
              </div>

              <form onSubmit={handleSubmitNotice} className="space-y-4">
                {/* Target Audience selector */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Target Audience
                  </label>
                  <select
                    value={formVisibleTo}
                    onChange={(e) => setFormVisibleTo(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                  >
                    <option value="all">Broadcast to All Students</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Notice Title
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Brief headline..."
                    required
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200"
                  />
                </div>

                {/* Body */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Announcement Body
                  </label>
                  <textarea
                    rows={6}
                    value={formBody}
                    onChange={(e) => setFormBody(e.target.value)}
                    placeholder="Enter announcement text..."
                    required
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200 resize-none"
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
                      <>
                        <span>Broadcast</span>
                        <Send className="h-3 w-3" />
                      </>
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
