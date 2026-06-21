'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { LogIn, UserPlus, Mail, Lock, User as UserIcon, ShieldAlert, BookOpen, GraduationCap, CheckSquare } from 'lucide-react';

const AVAILABLE_CLASSES = [
  { id: 'c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c00001', name: 'FY Computer Engineering', year: 1 },
  { id: 'c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c00002', name: 'SY Computer Engineering', year: 2 },
  { id: 'c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c00003', name: 'TY Computer Engineering', year: 3 },
];

const AVAILABLE_SUBJECTS = [
  'Software Engineering',
  'Advanced Java',
  'Web Technologies',
  'Database Management Systems',
  'Computer Networks',
  'Operating Systems',
];

export default function LoginPage() {
  const { login, signUp, loading } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  
  // Credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [error, setError] = useState<string | null>(null);

  // Student specific
  const [rollNo, setRollNo] = useState('');
  const [branch, setBranch] = useState('Computer Engineering');
  const [studentYear, setStudentYear] = useState(1);
  const [classId, setClassId] = useState(AVAILABLE_CLASSES[0].id);

  // Teacher specific
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  const toggleSubject = (subj: string) => {
    setSelectedSubjects(prev => 
      prev.includes(subj) ? prev.filter(s => s !== subj) : [...prev, subj]
    );
  };

  const toggleClass = (cId: string) => {
    setSelectedClasses(prev => 
      prev.includes(cId) ? prev.filter(c => c !== cId) : [...prev, cId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    if (isSignUp) {
      if (!fullName) {
        setError('Please enter your full name.');
        return;
      }

      const metadata: any = {
        full_name: fullName,
        role,
      };

      if (role === 'student') {
        metadata.roll_no = rollNo;
        metadata.branch = branch;
        metadata.year = studentYear;
        metadata.class_id = classId;
      } else {
        metadata.subjects = selectedSubjects;
        metadata.assigned_classes = selectedClasses;
      }

      const res = await signUp(email, password, metadata);
      if (!res.success && res.error) {
        setError(res.error);
      }
    } else {
      const res = await login(email, password);
      if (!res.success && res.error) {
        setError(res.error);
      }
    }
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-y-auto py-12 px-4 bg-slate-950">
      {/* Background Ambient Gradients */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 md:w-96 h-80 md:h-96 rounded-full bg-sky-500/10 blur-[80px] pointer-events-none animate-drift-one" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 md:w-96 h-80 md:h-96 rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none animate-drift-two" />

      {/* Card Wrapper */}
      <div className="w-full max-w-lg z-10 transition-all duration-300">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-sky-500/10 border border-sky-500/20 mb-4 text-sky-400">
            <GraduationCap className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">TriHub</h1>
          <p className="text-sm text-slate-400 mt-1.5">Campus Management Portal</p>
        </div>

        {/* Glassmorphic Login/Signup Card */}
        <div className="login-card p-6 md:p-8 backdrop-blur-md bg-slate-900/60 border border-slate-800 rounded-3xl shadow-2xl shadow-black/40">
          
          {/* Tab Selection */}
          <div className="flex border-b border-slate-800 mb-6">
            <button
              onClick={() => { setIsSignUp(false); setError(null); }}
              className={`flex-1 pb-3 text-sm font-semibold tracking-wide transition-all ${
                !isSignUp ? 'border-b-2 border-sky-500 text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsSignUp(true); setError(null); }}
              className={`flex-1 pb-3 text-sm font-semibold tracking-wide transition-all ${
                isSignUp ? 'border-b-2 border-sky-500 text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="text-xl font-bold text-white mb-6">
            {isSignUp ? 'Create a New Account' : 'Welcome Back'}
          </h2>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3 text-rose-400 text-sm">
              <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {isSignUp && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={loading}
                    required
                    placeholder="Aditya Shinde"
                    className="w-full pl-11 pr-4 py-3 bg-slate-950/40 border border-slate-800 hover:border-sky-500/40 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none rounded-xl text-white placeholder-slate-500 transition-all duration-200 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                  placeholder="name@trinity.edu"
                  className="w-full pl-11 pr-4 py-3 bg-slate-950/40 border border-slate-800 hover:border-sky-500/40 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none rounded-xl text-white placeholder-slate-500 transition-all duration-200 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Password
                </label>
                {!isSignUp && (
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
                  >
                    Forgot Password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 bg-slate-950/40 border border-slate-800 hover:border-sky-500/40 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none rounded-xl text-white placeholder-slate-500 transition-all duration-200 text-sm"
                />
              </div>
            </div>

            {isSignUp && (
              <div className="space-y-4 pt-2 border-t border-slate-800/60">
                {/* Role Selector */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Account Role
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setRole('student')}
                      className={`py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                        role === 'student'
                          ? 'bg-sky-500/10 border-sky-500 text-sky-400'
                          : 'bg-slate-950/20 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      Student
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('teacher')}
                      className={`py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                        role === 'teacher'
                          ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                          : 'bg-slate-950/20 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      Teacher
                    </button>
                  </div>
                </div>

                {/* Student Fields */}
                {role === 'student' && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                          Roll Number
                        </label>
                        <input
                          type="text"
                          required
                          value={rollNo}
                          onChange={(e) => setRollNo(e.target.value)}
                          placeholder="TY-CO-42"
                          className="w-full px-3 py-2 bg-slate-950/40 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                          Year
                        </label>
                        <select
                          value={studentYear}
                          onChange={(e) => {
                            const y = parseInt(e.target.value);
                            setStudentYear(y);
                            // Auto select matching class
                            const cls = AVAILABLE_CLASSES.find(c => c.year === y);
                            if (cls) setClassId(cls.id);
                          }}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-white text-sm"
                        >
                          <option value={1}>1st Year (FY)</option>
                          <option value={2}>2nd Year (SY)</option>
                          <option value={3}>3rd Year (TY)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                        Class Registration
                      </label>
                      <select
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-white text-sm"
                      >
                        {AVAILABLE_CLASSES.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Teacher Fields */}
                {role === 'teacher' && (
                  <div className="space-y-4 animate-fadeIn">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-2">
                        Select Subjects Taught
                      </label>
                      <div className="grid grid-cols-2 gap-2 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80 max-h-36 overflow-y-auto">
                        {AVAILABLE_SUBJECTS.map((subj) => (
                          <button
                            type="button"
                            key={subj}
                            onClick={() => toggleSubject(subj)}
                            className={`flex items-center gap-2 p-1.5 rounded-lg text-left text-xs transition-colors ${
                              selectedSubjects.includes(subj)
                                ? 'bg-sky-500/10 text-sky-400'
                                : 'text-slate-400 hover:bg-slate-850'
                            }`}
                          >
                            <CheckSquare className={`h-4.5 w-4.5 shrink-0 ${selectedSubjects.includes(subj) ? 'fill-sky-500/20' : 'text-slate-600'}`} />
                            <span className="truncate">{subj}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-2">
                        Assign Classes
                      </label>
                      <div className="flex flex-col gap-2 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                        {AVAILABLE_CLASSES.map((cls) => (
                          <button
                            type="button"
                            key={cls.id}
                            onClick={() => toggleClass(cls.id)}
                            className={`flex items-center gap-2 p-1.5 rounded-lg text-left text-xs transition-colors ${
                              selectedClasses.includes(cls.id)
                                ? 'bg-sky-500/10 text-sky-400'
                                : 'text-slate-400 hover:bg-slate-850'
                            }`}
                          >
                            <CheckSquare className={`h-4.5 w-4.5 shrink-0 ${selectedClasses.includes(cls.id) ? 'fill-sky-500/20' : 'text-slate-600'}`} />
                            <span>{cls.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 disabled:bg-sky-500/50 text-white rounded-xl font-semibold text-sm shadow-lg shadow-sky-500/10 flex items-center justify-center gap-2 hover:gap-3 transition-all duration-250 cursor-pointer disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isSignUp ? (
                <>
                  <span>Create Account</span>
                  <UserPlus className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <LogIn className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
