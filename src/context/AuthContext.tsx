'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { User, Student, Teacher } from '@/lib/mockData';

interface AuthUser extends User {
  studentProfile?: Student;
  teacherProfile?: Teacher;
  photo_url?: string;
}

interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    metadata: {
      full_name: string;
      role: 'student' | 'teacher';
      roll_no?: string;
      branch?: string;
      year?: number;
      class_id?: string;
      subjects?: string[];
      assigned_classes?: string[];
    }
  ) => Promise<{ success: boolean; error?: string }>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const router = useRouter();
  const pathname = usePathname();

  // Toast Helpers
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substring(7);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  const fetchProfileAndRoleData = async (authUser: any): Promise<AuthUser | null> => {
    try {
      // 1. Fetch user profile from public.users
      const { data: userProfile, error: profileErr } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (profileErr || !userProfile) {
        console.error('Error fetching user profile:', profileErr);
        return null;
      }

      const mergedUser: AuthUser = {
        ...userProfile,
      };

      // 2. Fetch role-specific details
      if (userProfile.role === 'student') {
        const { data: studentProfile, error: studentErr } = await supabase
          .from('students')
          .select('*')
          .eq('id', userProfile.id)
          .single();

        if (!studentErr && studentProfile) {
          mergedUser.studentProfile = {
            ...studentProfile,
            user_id: studentProfile.id,
          };
        } else {
          console.error('Error fetching student profile:', studentErr);
        }
      } else if (userProfile.role === 'teacher') {
        const { data: teacherProfile, error: teacherErr } = await supabase
          .from('teachers')
          .select('*')
          .eq('id', userProfile.id)
          .single();

        if (!teacherErr && teacherProfile) {
          mergedUser.teacherProfile = {
            ...teacherProfile,
            user_id: teacherProfile.id,
          };
        } else {
          console.error('Error fetching teacher profile:', teacherErr);
        }
      }

      return mergedUser;
    } catch (e) {
      console.error('Exception fetching profile data:', e);
      return null;
    }
  };

  useEffect(() => {
    let mounted = true;

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: any, session: any) => {
      if (session?.user) {
        const fullUser = await fetchProfileAndRoleData(session.user);
        if (mounted) {
          setUser(fullUser);
          setLoading(false);

          // Redirect to appropriate dashboard if on login/forgot-password pages
          if (fullUser && (pathname === '/login' || pathname === '/' || pathname === '/forgot-password')) {
            if (fullUser.role === 'student') {
              router.replace('/student/dashboard');
            } else if (fullUser.role === 'teacher') {
              router.replace('/teacher/dashboard');
            }
          }
        }
      } else {
        if (mounted) {
          setUser(null);
          setLoading(false);

          // Redirect to login if accessing protected routes
          if (pathname.startsWith('/student') || pathname.startsWith('/teacher')) {
            router.replace('/login');
          }
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        showToast(error.message, 'error');
        setLoading(false);
        return { success: false, error: error.message };
      }

      showToast('Login successful!', 'success');
      return { success: true };
    } catch (err: any) {
      const msg = err.message || 'An unexpected error occurred';
      showToast(msg, 'error');
      setLoading(false);
      return { success: false, error: msg };
    }
  }, [showToast]);

  const signUp = useCallback(async (
    email: string,
    password: string,
    metadata: {
      full_name: string;
      role: 'student' | 'teacher';
      roll_no?: string;
      branch?: string;
      year?: number;
      class_id?: string;
      subjects?: string[];
      assigned_classes?: string[];
    }
  ) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: metadata.full_name,
            role: metadata.role,
            roll_no: metadata.roll_no,
            branch: metadata.branch,
            year: metadata.year,
            class_id: metadata.class_id,
            subjects: metadata.subjects,
            assigned_classes: metadata.assigned_classes,
          },
        },
      });

      if (error) {
        showToast(error.message, 'error');
        setLoading(false);
        return { success: false, error: error.message };
      }

      showToast('Registration successful! Logging you in...', 'success');
      return { success: true };
    } catch (err: any) {
      const msg = err.message || 'An unexpected error occurred';
      showToast(msg, 'error');
      setLoading(false);
      return { success: false, error: msg };
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    showToast('Logged out successfully.', 'info');
    router.replace('/login');
    setLoading(false);
  }, [showToast, router]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, signUp, showToast, toasts, removeToast }}>
      {children}
      
      {/* Toast Notification Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-lg shadow-lg text-white font-medium flex items-center justify-between transition-all duration-300 transform translate-y-0 scale-100 ${
              toast.type === 'success'
                ? 'bg-emerald-600'
                : toast.type === 'error'
                ? 'bg-rose-600'
                : 'bg-indigo-600'
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => removeToast(toast.id)}
              className="ml-4 text-white hover:text-gray-200 focus:outline-none text-xl"
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
