'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Send, CheckCircle2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 1500);
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden px-4">
      {/* Background Ambient Gradients */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 md:w-96 h-80 md:h-96 rounded-full bg-sky-500/10 blur-[80px] pointer-events-none animate-drift-one" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 md:w-96 h-80 md:h-96 rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none animate-drift-two" />

      {/* Login Card Wrapper */}
      <div className="w-full max-w-md z-10 transition-all duration-300">
        <div className="login-card p-8 backdrop-blur-md">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Login</span>
          </Link>

          {!submitted ? (
            <>
              <h2 className="text-xl font-bold text-white mb-2">Reset Password</h2>
              <p className="text-sm text-slate-400 mb-6">
                Enter your registered college email address and we'll simulate sending password reset instructions.
              </p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <Mail className="h-5 w-5" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      required
                      placeholder="name@trinity.edu"
                      className="w-full pl-11 pr-4 py-3 bg-slate-900/40 border border-slate-800 hover:border-sky-500/40 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none rounded-xl text-white placeholder-slate-500 transition-all duration-200 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 disabled:bg-sky-500/50 text-white rounded-xl font-semibold text-sm shadow-lg shadow-sky-500/10 flex items-center justify-center gap-2 hover:gap-3 transition-all duration-250 cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Send Reset Link</span>
                      <Send className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-4 text-emerald-400">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Simulated Link Sent!</h2>
              <p className="text-sm text-slate-400 mb-6">
                A password reset email has been simulated for <b>{email}</b>. In a production environment, this link would reset your credentials.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="w-full py-3 px-4 bg-slate-950/50 hover:bg-slate-900/60 active:bg-slate-900 border border-slate-800 text-slate-200 hover:text-white rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer"
              >
                Try Another Email
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
