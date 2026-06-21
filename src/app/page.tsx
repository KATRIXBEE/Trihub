'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { GraduationCap } from 'lucide-react';

export default function RootPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        if (user.role === 'student') {
          router.replace('/student/dashboard');
        } else if (user.role === 'teacher') {
          router.replace('/teacher/dashboard');
        }
      } else {
        router.replace('/login');
      }
    }
  }, [user, loading, router]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="inline-flex items-center justify-center p-4 rounded-3xl bg-sky-500/10 border border-sky-500/20 text-sky-400 animate-pulse">
          <GraduationCap className="h-12 w-12" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">TriHub</h1>
          <p className="text-sm text-slate-400">Loading your secure session...</p>
        </div>
        <div className="h-1.5 w-32 bg-slate-800 rounded-full overflow-hidden mt-2">
          <div className="h-full bg-sky-500 rounded-full animate-loading-bar" />
        </div>
      </div>

      <style jsx global>{`
        @keyframes loading-bar {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        .animate-loading-bar {
          animation: loading-bar 1.5s infinite ease-in-out;
          width: 100%;
        }
      `}</style>
    </main>
  );
}
