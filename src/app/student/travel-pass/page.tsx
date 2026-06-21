'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { TravelPass } from '@/lib/mockData';
import { Bus, CheckCircle2, AlertTriangle, Clock, RefreshCw, Send } from 'lucide-react';

export default function StudentTravelPassPage() {
  const { user, showToast } = useAuth();
  const [pass, setPass] = useState<TravelPass | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState('Kothrud - Trinity Campus');

  const routesList = [
    'Kothrud - Trinity Campus',
    'Shivajinagar - Trinity Campus',
    'Hadapsar - Trinity Campus',
    'Katraj - Trinity Campus',
    'Pimpri - Trinity Campus',
  ];

  useEffect(() => {
    async function fetchTravelPass() {
      if (!user?.studentProfile?.id) return;
      try {
        const { data, error } = await supabase
          .from('travel_passes')
          .select('*')
          .eq('student_id', user.studentProfile.id);

        if (error) {
          showToast(error.message, 'error');
        } else if (data && data.length > 0) {
          setPass(data[0]);
          setSelectedRoute(data[0].route);
        }
      } catch (err: any) {
        showToast(err.message || 'Error fetching travel pass data', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchTravelPass();
  }, [user, showToast]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.studentProfile?.id) return;

    setActionLoading(true);
    try {
      const validityDate = new Date();
      validityDate.setMonth(validityDate.getMonth() + 6); // Valid for 6 months
      const validUntilStr = validityDate.toISOString().split('T')[0];

      if (pass) {
        // Update existing pass
        const { error } = await supabase
          .from('travel_passes')
          .update({
            route: selectedRoute,
            status: 'pending',
            valid_until: validUntilStr,
          })
          .eq('id', pass.id);

        if (error) {
          showToast(error.message, 'error');
        } else {
          setPass({
            ...pass,
            route: selectedRoute,
            status: 'pending',
            valid_until: validUntilStr,
          });
          showToast('Bus pass renewal request submitted successfully!', 'success');
        }
      } else {
        // Create new pass
        const { data, error } = await supabase
          .from('travel_passes')
          .insert({
            student_id: user.studentProfile.id,
            route: selectedRoute,
            valid_until: validUntilStr,
            status: 'pending',
          })
          .select()
          .single();

        if (error) {
          showToast(error.message, 'error');
        } else {
          setPass({
            id: data?.id || Math.random().toString(),
            student_id: user.studentProfile.id,
            route: selectedRoute,
            valid_until: validUntilStr,
            status: 'pending',
          });
          showToast('Bus pass application submitted successfully!', 'success');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to submit request', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: 'active' | 'pending' | 'expired') => {
    switch (status) {
      case 'active':
        return { label: 'Active', bg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400', icon: CheckCircle2 };
      case 'pending':
        return { label: 'Renewal Pending', bg: 'bg-amber-500/10 border-amber-500/20 text-amber-400', icon: Clock };
      case 'expired':
        return { label: 'Expired', bg: 'bg-rose-500/10 border-rose-500/20 text-rose-400', icon: AlertTriangle };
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
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Campus Travel Pass</h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">Apply for bus passes, verify routes, and submit renewals</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pass Details Column */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Current Pass Information</h3>

          {pass ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-xl">
                    <Bus className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-base">TriHub Bus Route Pass</h4>
                    <p className="text-xs text-slate-500">ID: TP-{pass.id.substring(0, 6).toUpperCase()}</p>
                  </div>
                </div>

                {(() => {
                  const { label, bg, icon: Icon } = getStatusBadge(pass.status);
                  return (
                    <span className={`inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${bg}`}>
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </span>
                  );
                })()}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs md:text-sm">
                <div className="space-y-1">
                  <span className="text-slate-500 font-medium block">Route Details</span>
                  <span className="font-bold text-white block">{pass.route}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 font-medium block">Validity Date</span>
                  <span className="font-bold text-white block">
                    Valid until: {new Date(pass.valid_until).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
              <Bus className="h-12 w-12 mx-auto text-slate-600 mb-3 animate-pulse" />
              <p className="font-semibold text-sm">No active travel pass found</p>
              <p className="text-xs text-slate-600 mt-1">Fill in the renewal application form below to request a new bus pass.</p>
            </div>
          )}
        </div>

        {/* Renewal Request Form */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            {pass ? 'Renewal Request' : 'New Pass Application'}
          </h3>
          
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <form onSubmit={handleSubmitRequest} className="space-y-5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Select Bus Route
                </label>
                <select
                  value={selectedRoute}
                  onChange={(e) => setSelectedRoute(e.target.value)}
                  disabled={actionLoading || (!!pass && pass.status === 'pending')}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/10 focus:border-sky-500 transition-all duration-200"
                >
                  {routesList.map((route) => (
                    <option key={route} value={route}>
                      {route}
                    </option>
                  ))}
                </select>
              </div>

              {pass && pass.status === 'pending' ? (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-start gap-2 text-[10px] font-medium leading-relaxed">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Renewal request is already pending review. Changes are locked until approval.</span>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-2.5 px-4 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer shadow-md shadow-sky-500/5 hover:shadow-sky-500/10"
                >
                  {actionLoading ? (
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : pass ? (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      <span>Request Pass Renewal</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit Application</span>
                    </>
                  )}
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
