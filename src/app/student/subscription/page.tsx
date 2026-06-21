'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Subscription } from '@/lib/mockData';
import { CreditCard, CheckCircle2, History, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function StudentSubscriptionPage() {
  const { user, showToast } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingSub, setPayingSub] = useState<Subscription | null>(null);
  const [processing, setProcessing] = useState(false);

  // Form Fields
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  useEffect(() => {
    async function fetchSubscriptions() {
      if (!user?.studentProfile?.id) return;
      try {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('student_id', user.studentProfile.id);

        if (error) {
          showToast(error.message, 'error');
        } else if (data) {
          setSubscriptions(data);
        }
      } catch (err: any) {
        showToast(err.message || 'Error fetching subscriptions', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchSubscriptions();
  }, [user, showToast]);

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingSub) return;

    if (cardNumber.length < 16 || expiry.length < 5 || cvv.length < 3) {
      showToast('Please enter valid mock payment details.', 'error');
      return;
    }

    setProcessing(true);

    // Simulate payment transaction delay
    setTimeout(async () => {
      try {
        const { error } = await supabase
          .from('subscriptions')
          .update({ status: 'paid' })
          .eq('id', payingSub.id);

        if (error) {
          showToast(error.message, 'error');
        } else {
          // Optimistic local state update
          setSubscriptions((prev) =>
            prev.map((sub) => (sub.id === payingSub.id ? { ...sub, status: 'paid' as const } : sub))
          );
          showToast('Payment successful! Invoice has been cleared.', 'success');
          
          // Trigger confetti!
          confetti({
            particleCount: 120,
            spread: 60,
            origin: { y: 0.6 },
          });

          // Reset modal state
          setPayingSub(null);
          setCardNumber('');
          setExpiry('');
          setCvv('');
        }
      } catch (err: any) {
        showToast(err.message || 'Failed to process payment', 'error');
      } finally {
        setProcessing(false);
      }
    }, 1800);
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="h-48 bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  const dueSubscriptions = subscriptions.filter((s) => s.status === 'due');
  const paidSubscriptions = subscriptions.filter((s) => s.status === 'paid');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Subscriptions & Fees</h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">Manage outstanding college invoices, dues, and payment histories</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dues List */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Outstanding Invoices</h3>

          {dueSubscriptions.length === 0 ? (
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex items-center gap-3.5 text-emerald-400">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div>
                <p className="font-bold text-sm">All dues cleared!</p>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">You have no pending subscription or fee invoices.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {dueSubscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-base">Semester Tuition Fee</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-rose-500/20 bg-rose-500/10 text-rose-400">
                        Due
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      Due Date: {new Date(sub.due_date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-xl font-extrabold text-white">₹{sub.amount.toLocaleString()}</span>
                    <button
                      onClick={() => setPayingSub(sub)}
                      className="px-4 py-2 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white rounded-xl font-semibold text-xs transition-all duration-200 cursor-pointer shadow-md shadow-sky-500/5"
                    >
                      Pay Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Paid Invoices List */}
          <div className="pt-4 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              <span>Paid Transaction History</span>
            </h3>

            {paidSubscriptions.length === 0 ? (
              <p className="text-xs text-slate-600 italic">No past transactions found.</p>
            ) : (
              <div className="space-y-3">
                {paidSubscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-4 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-0.5">
                      <p className="font-bold text-xs text-slate-300">Semester Tuition Fee (Cleared)</p>
                      <p className="text-[10px] text-slate-500">Invoice ID: INV-{sub.id.substring(0, 6).toUpperCase()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-200">₹{sub.amount.toLocaleString()}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 uppercase tracking-wide">
                        Paid
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Security / FAQ sidebar */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Payment Security</h3>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3 text-slate-400">
              <AlertCircle className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-300">Mock Sandbox Warning</p>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  This transaction is processed inside the local sandbox database simulator. No actual money will be charged. Do not input real bank account credentials.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Simulated Card Payment Modal Dialog */}
      {payingSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
              <CreditCard className="h-5 w-5 text-sky-400" />
              <h3 className="font-bold text-white text-base">Complete Payment</h3>
            </div>

            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                <span className="text-slate-400 font-medium">Clearance Amount:</span>
                <span className="font-bold text-white text-base">₹{payingSub.amount.toLocaleString()}</span>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Mock Card Number
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="4111 2222 3333 4444"
                  required
                  disabled={processing}
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Expiry (MM/YY)
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="12/28"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    required
                    disabled={processing}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    CVV Code
                  </label>
                  <input
                    type="password"
                    maxLength={3}
                    placeholder="***"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                    required
                    disabled={processing}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 focus:outline-none rounded-xl text-white placeholder-slate-600 text-xs transition-all duration-200"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setPayingSub(null)}
                  disabled={processing}
                  className="flex-1 py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl font-semibold text-xs cursor-pointer transition-all duration-200 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer shadow-md shadow-sky-500/5"
                >
                  {processing ? (
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span>Submit Payment</span>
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
