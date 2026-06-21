'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Competition, CompetitionRegistration } from '@/lib/mockData';
import { Trophy, Calendar, CheckCircle2, UserCheck } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function StudentCompetitionsPage() {
  const { user, showToast } = useAuth();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [registrations, setRegistrations] = useState<CompetitionRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function fetchData() {
      if (!user?.studentProfile?.id) return;
      try {
        const [compRes, regRes] = await Promise.all([
          supabase.from('competitions').select('*'),
          supabase.from('competition_registrations').select('*').eq('student_id', user.studentProfile.id),
        ]);

        if (compRes.error) throw new Error(compRes.error.message);
        if (regRes.error) throw new Error(regRes.error.message);

        if (compRes.data) setCompetitions(compRes.data);
        if (regRes.data) setRegistrations(regRes.data);
      } catch (err: any) {
        showToast(err.message || 'Error fetching competition records', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [user, showToast]);

  const handleRegister = async (compId: string, compTitle: string) => {
    if (!user?.studentProfile?.id) return;
    
    setActionLoading((prev) => ({ ...prev, [compId]: true }));
    try {
      const { data, error } = await supabase
        .from('competition_registrations')
        .insert({
          competition_id: compId,
          student_id: user.studentProfile.id,
        })
        .select()
        .single();

      if (error) {
        showToast(error.message, 'error');
      } else {
        // Optimistic state update
        setRegistrations((prev) => [
          ...prev,
          {
            id: data?.id || Math.random().toString(),
            competition_id: compId,
            student_id: user.studentProfile!.id,
            registered_at: new Date().toISOString(),
          },
        ]);

        showToast(`Successfully registered for ${compTitle}!`, 'success');
        
        // Premium Micro-Interaction Confetti Trigger
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#0ea5e9', '#6366f1', '#a855f7'],
        });
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to register', 'error');
    } finally {
      setActionLoading((prev) => ({ ...prev, [compId]: false }));
    }
  };

  const isRegistered = (compId: string) => {
    return registrations.some((reg) => reg.competition_id === compId);
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 bg-slate-800 rounded-2xl" />
          <div className="h-48 bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">College Competitions</h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">Explore hackathons, coding contests, and extracurricular activities</p>
      </div>

      {competitions.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
          <Trophy className="h-12 w-12 mx-auto text-slate-600 mb-3 animate-pulse" />
          <p className="font-semibold text-sm">No ongoing competitions</p>
          <p className="text-xs text-slate-600 mt-1">Check back later for newly announced events.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {competitions.map((comp) => {
            const registered = isRegistered(comp.id);
            const isPending = !!actionLoading[comp.id];

            return (
              <div
                key={comp.id}
                className={`bg-slate-900 border rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-lg shadow-black/10 ${
                  registered
                    ? 'border-emerald-500/20 hover:border-emerald-500/30'
                    : 'border-slate-800 hover:border-sky-500/30'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-bold text-white text-base md:text-lg tracking-tight truncate max-w-[200px]">
                      {comp.title}
                    </h3>
                    <Trophy className={`h-5 w-5 shrink-0 ${registered ? 'text-emerald-400' : 'text-slate-500'}`} />
                  </div>

                  <p className="text-xs md:text-sm text-slate-400 leading-relaxed line-clamp-3">
                    {comp.description}
                  </p>

                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <Calendar className="h-4 w-4 text-slate-600" />
                    <span>
                      Deadline: {new Date(comp.deadline).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/40">
                  {registered ? (
                    <button
                      disabled
                      className="w-full py-2.5 px-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-not-allowed"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Registered</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleRegister(comp.id, comp.title)}
                      disabled={isPending}
                      className="w-full py-2.5 px-4 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 disabled:bg-sky-500/50 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed shadow-md shadow-sky-500/5 hover:shadow-sky-500/10"
                    >
                      {isPending ? (
                        <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <UserCheck className="h-4 w-4" />
                          <span>Register Now</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
