'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Competition, Student } from '@/lib/mockData';
import { Trophy, Plus, Calendar, Users, FileSpreadsheet, Trash2 } from 'lucide-react';

interface RegistrationDetail {
  id: string;
  competition_id: string;
  student_id: string;
  registered_at: string;
  studentName: string;
  studentRoll: string;
  studentBranch: string;
}

export default function TeacherCompetitionsPage() {
  const { user, showToast } = useAuth();

  // Data States
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationDetail[]>([]);
  const [selectedComp, setSelectedComp] = useState<Competition | null>(null);
  const [loading, setLoading] = useState(true);

  // Form States
  const [showAddForm, setShowAddForm] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDeadline, setFormDeadline] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [compRes, regRes, stdRes, usrRes] = await Promise.all([
          supabase.from('competitions').select('*'),
          supabase.from('competition_registrations').select('*'),
          supabase.from('students').select('*'),
          supabase.from('users').select('id, full_name'),
        ]);

        if (compRes.error) throw compRes.error;
        if (regRes.error) throw regRes.error;
        if (stdRes.error) throw stdRes.error;
        if (usrRes.error) throw usrRes.error;

        if (compRes.data) {
          // Sort deadline descending
          const list = [...compRes.data].sort((a, b) => new Date(b.deadline).getTime() - new Date(a.deadline).getTime());
          setCompetitions(list);
          if (list.length > 0) {
            setSelectedComp(list[0]);
          }
        }

        // Map Registrations with student info
        if (regRes.data && stdRes.data && usrRes.data) {
          const detailedRegs: RegistrationDetail[] = regRes.data.map((reg: any) => {
            const student = stdRes.data.find((s: Student) => s.id === reg.student_id);
            const usr = student ? usrRes.data.find((u: any) => u.id === student.id) : null;
            return {
              id: reg.id,
              competition_id: reg.competition_id,
              student_id: reg.student_id,
              registered_at: reg.registered_at,
              studentName: usr ? usr.full_name : 'Unknown Student',
              studentRoll: student ? student.roll_no : 'N/A',
              studentBranch: student ? student.branch : 'N/A',
            };
          });
          setRegistrations(detailedRegs);
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading competitions', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user, showToast]);

  const handleSubmitCompetition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formDesc || !formDeadline) {
      showToast('Please fill in all fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('competitions')
        .insert({
          title: formTitle,
          description: formDesc,
          deadline: formDeadline,
          posted_by: user!.id,
        })
        .select()
        .single();

      if (error) {
        showToast(error.message, 'error');
      } else {
        const newComp: Competition = {
          id: data?.id || Math.random().toString(),
          title: formTitle,
          description: formDesc,
          deadline: formDeadline,
          posted_by: user!.id,
        };

        setCompetitions((prev) => [newComp, ...prev]);
        setSelectedComp(newComp);
        showToast('Competition event created successfully!', 'success');
        
        // Reset form
        setFormTitle('');
        setFormDesc('');
        setFormDeadline('');
        setShowAddForm(false);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to create competition', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCompetition = async (id: string) => {
    if (!confirm('Are you sure you want to delete this competition? All student registrations will be deleted.')) return;

    try {
      const { error } = await supabase
        .from('competitions')
        .delete()
        .eq('id', id);

      if (error) {
        showToast(error.message, 'error');
      } else {
        setCompetitions((prev) => prev.filter((c) => c.id !== id));
        setRegistrations((prev) => prev.filter((r) => r.competition_id !== id));
        setSelectedComp(null);
        showToast('Competition deleted.', 'info');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete competition', 'error');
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

  // Filter registrations for the selected competition
  const activeRegs = selectedComp ? registrations.filter((r) => r.competition_id === selectedComp.id) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Extracurricular Coordinator</h2>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">Publish college contests and monitor registered participants</p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl font-semibold text-xs transition-all duration-200 cursor-pointer shadow-md shadow-indigo-600/5"
        >
          <Plus className="h-4 w-4" />
          <span>Launch Contest</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Competitions List */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Contests Catalog</h3>
          {competitions.length === 0 ? (
            <p className="text-xs text-slate-600 italic">No events launched yet.</p>
          ) : (
            <div className="space-y-3">
              {competitions.map((comp) => {
                const count = registrations.filter((r) => r.competition_id === comp.id).length;
                return (
                  <div
                    key={comp.id}
                    onClick={() => setSelectedComp(comp)}
                    className={`bg-slate-900 border p-4 rounded-xl cursor-pointer transition-all duration-200 hover:border-indigo-500/30 ${
                      selectedComp?.id === comp.id ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-800/80'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2 mb-1.5">
                      <span className="font-bold text-sm text-white truncate max-w-[180px]">{comp.title}</span>
                      <Trophy className={`h-4.5 w-4.5 shrink-0 ${selectedComp?.id === comp.id ? 'text-indigo-400' : 'text-slate-500'}`} />
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium">
                      <span>Registrations: <b>{count}</b></span>
                      <span>End: {new Date(comp.deadline).toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Competition details & Registrations table */}
        <div className="lg:col-span-2 space-y-6">
          {selectedComp ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-lg space-y-6">
              {/* Event Description summary */}
              <div className="flex justify-between items-start gap-4 border-b border-slate-800/60 pb-4">
                <div className="space-y-1">
                  <h4 className="font-bold text-white text-base md:text-lg tracking-tight">{selectedComp.title}</h4>
                  <p className="text-xs text-slate-500">
                    Deadline: {new Date(selectedComp.deadline).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDeleteCompetition(selectedComp.id)}
                    className="p-2 border border-slate-800 hover:border-rose-500/30 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl transition-all duration-200 cursor-pointer"
                    title="Delete Competition"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Contest Description</span>
                <p className="text-xs md:text-sm text-slate-400 leading-relaxed">{selectedComp.description}</p>
              </div>

              {/* Registrations list */}
              <div className="pt-4 space-y-3">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-indigo-400" />
                  <span>Enrolled Competitors ({activeRegs.length})</span>
                </h5>

                {activeRegs.length === 0 ? (
                  <div className="border border-dashed border-slate-800 rounded-xl p-6 text-center text-slate-600 text-xs">
                    No students registered for this event yet.
                  </div>
                ) : (
                  <div className="border border-slate-800/60 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-950/40 border-b border-slate-800 text-slate-400 font-semibold">
                          <th className="p-3 w-[120px]">Roll No</th>
                          <th className="p-3">Student Name</th>
                          <th className="p-3">Branch</th>
                          <th className="p-3 text-center">Registration Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeRegs.map((reg) => (
                          <tr key={reg.id} className="border-b border-slate-800/40 hover:bg-slate-900/10">
                            <td className="p-3 font-mono font-bold text-slate-300">{reg.studentRoll}</td>
                            <td className="p-3 font-semibold text-white">{reg.studentName}</td>
                            <td className="p-3 text-slate-400">{reg.studentBranch}</td>
                            <td className="p-3 text-center text-slate-500">
                              {new Date(reg.registered_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
              <FileSpreadsheet className="h-12 w-12 mx-auto text-slate-600 mb-3" />
              <p className="font-semibold text-sm">Select an event from catalog</p>
            </div>
          )}
        </div>
      </div>

      {/* Launcher Form Sidebar */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <Trophy className="h-5 w-5 text-indigo-400" />
              <h3 className="font-bold text-white text-base">Launch Competition</h3>
            </div>

            <form onSubmit={handleSubmitCompetition} className="space-y-4">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Competition Name
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Trinity Hackathon 2026"
                  required
                  disabled={submitting}
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200"
                />
              </div>

              {/* Deadline */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Registration Close Date
                </label>
                <input
                  type="date"
                  value={formDeadline}
                  onChange={(e) => setFormDeadline(e.target.value)}
                  required
                  disabled={submitting}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Contest Guidelines & Details
                </label>
                <textarea
                  rows={4}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Enter details, rules, prize criteria..."
                  required
                  disabled={submitting}
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl font-semibold text-xs cursor-pointer transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer shadow-md shadow-indigo-600/5"
                >
                  {submitting ? (
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span>Launch Contest</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
