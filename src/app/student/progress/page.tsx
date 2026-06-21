'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { TrendingUp, Calendar, Award, BarChart4 } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

const ATTENDANCE_TREND_DATA = [
  { month: 'Jan', Rate: 85 },
  { month: 'Feb', Rate: 88 },
  { month: 'Mar', Rate: 84 },
  { month: 'Apr', Rate: 91 },
  { month: 'May', Rate: 87 },
  { month: 'Jun', Rate: 82.5 },
];

const GRADE_PROGRESS_DATA = [
  { sem: 'Sem 1', SGPA: 7.8 },
  { sem: 'Sem 2', SGPA: 8.1 },
  { sem: 'Sem 3', SGPA: 8.4 },
  { sem: 'Sem 4', SGPA: 8.27 },
  { sem: 'Sem 5', SGPA: 8.97 },
];

export default function StudentProgressPage() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-slate-800 rounded-2xl" />
          <div className="h-80 bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Performance Analytics</h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">Visual representation of your academic journey and attendance trends</p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trend Line Chart */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/10">
          <div className="flex items-center gap-2 mb-6 border-b border-slate-800/40 pb-3">
            <Calendar className="h-5 w-5 text-sky-400" />
            <h3 className="font-bold text-white text-sm md:text-base">Attendance Trend (Past 6 Months)</h3>
          </div>

          <div className="h-72 w-full text-xs font-semibold">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={ATTENDANCE_TREND_DATA}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#64748b" />
                <YAxis domain={[50, 100]} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ color: '#94a3b8' }} />
                <Line
                  name="Presence %"
                  type="monotone"
                  dataKey="Rate"
                  stroke="#0ea5e9"
                  strokeWidth={3}
                  activeDot={{ r: 8 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Grade Progress Bar Chart */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/10">
          <div className="flex items-center gap-2 mb-6 border-b border-slate-800/40 pb-3">
            <Award className="h-5 w-5 text-sky-400" />
            <h3 className="font-bold text-white text-sm md:text-base">Semester-wise SGPA Progress</h3>
          </div>

          <div className="h-72 w-full text-xs font-semibold">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={GRADE_PROGRESS_DATA}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="sem" stroke="#64748b" />
                <YAxis domain={[0, 10]} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ color: '#94a3b8' }} />
                <Bar
                  name="SGPA Score"
                  dataKey="SGPA"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Insights Row */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-start gap-4">
        <div className="p-3 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-xl">
          <TrendingUp className="h-6 w-6" />
        </div>
        <div>
          <h4 className="font-bold text-white mb-1">Academic Summary Insight</h4>
          <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
            Your SGPA has seen a steady upward progression, climbing from <b>7.8</b> in Semester 1 to a peak of <b>8.97</b> in Semester 5. This correlates positively with your attendance trends, which have consistently remained above the required 75% baseline. Keep up the great work!
          </p>
        </div>
      </div>
    </div>
  );
}
