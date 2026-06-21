'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Student, Result, Attendance, CollegeClass } from '@/lib/mockData';
import { Users, User, ArrowLeft, BarChart2, CalendarDays, Award, ChevronRight } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export default function TeacherProgressPage() {
  const { user, showToast } = useAuth();
  const [mounted, setMounted] = useState(false);

  // Selector states
  const [classes, setClasses] = useState<CollegeClass[]>([]);
  const [selectedClass, setSelectedClass] = useState('');

  // Data states
  const [students, setStudents] = useState<(Student & { full_name: string; email: string })[]>([]);
  const [loading, setLoading] = useState(true);

  // Detail View State (Selected Student)
  const [activeStudent, setActiveStudent] = useState<(Student & { full_name: string; email: string }) | null>(null);
  const [studentResults, setStudentResults] = useState<Result[]>([]);
  const [studentAttendance, setStudentAttendance] = useState<Attendance[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load teacher assigned classes
  useEffect(() => {
    async function loadMetadata() {
      if (!user) return;
      if (!user.teacherProfile) {
        setLoading(false);
        return;
      }
      
      if (!user.teacherProfile.assigned_classes || user.teacherProfile.assigned_classes.length === 0) {
        setClasses([]);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('classes')
          .select('*')
          .in('id', user.teacherProfile.assigned_classes);

        if (error) throw error;

        if (data) {
          setClasses(data);
          if (data.length > 0) {
            setSelectedClass(data[0].id);
          }
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading classes', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadMetadata();
  }, [user, showToast]);

  // Load students in class
  useEffect(() => {
    async function loadClassStudents() {
      if (!selectedClass) return;
      setLoading(true);
      try {
        const { data: stdData, error: stdErr } = await supabase
          .from('students')
          .select('*')
          .eq('class_id', selectedClass);

        if (stdErr) throw stdErr;

        if (stdData && stdData.length > 0) {
          const userIds = stdData.map((s: any) => s.id);
          const { data: usrData, error: usrErr } = await supabase
            .from('users')
            .select('id, full_name, email')
            .in('id', userIds);

          if (usrErr) throw usrErr;

          const joined = stdData.map((s: any) => {
            const u = usrData?.find((usr: any) => usr.id === s.id);
            return {
              ...s,
              full_name: u ? u.full_name : 'Unknown Student',
              email: u ? u.email : 'N/A',
            };
          });

          joined.sort((a: any, b: any) => a.roll_no.localeCompare(b.roll_no));
          setStudents(joined);
        } else {
          setStudents([]);
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading students list', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadClassStudents();
  }, [selectedClass, showToast]);

  // Load detailed statistics for active student
  useEffect(() => {
    async function loadStudentDetails() {
      if (!activeStudent) return;
      setDetailLoading(true);
      try {
        const [resData, attData] = await Promise.all([
          supabase.from('results').select('*').eq('student_id', activeStudent.id),
          supabase.from('attendance').select('*').eq('student_id', activeStudent.id),
        ]);

        if (resData.error) throw resData.error;
        if (attData.error) throw attData.error;

        setStudentResults(resData.data || []);
        setStudentAttendance(attData.data || []);
      } catch (err: any) {
        showToast(err.message || 'Error loading student details', 'error');
      } finally {
        setDetailLoading(false);
      }
    }

    loadStudentDetails();
  }, [activeStudent, showToast]);

  // Statistics calculation helpers
  const calculateAttendanceRate = (records: Attendance[]) => {
    if (records.length === 0) return 0;
    const present = records.filter((r) => r.status === 'present').length;
    return (present / records.length) * 100;
  };

  const getRechartsGradeData = (records: Result[]) => {
    // Group by semester and calculate average percentage
    const semesters = Array.from(new Set(records.map((r) => r.semester))).sort();
    return semesters.map((sem) => {
      const semResults = records.filter((r) => r.semester === sem);
      const totalMax = semResults.reduce((sum, r) => sum + r.max_marks, 0);
      const totalObtained = semResults.reduce((sum, r) => sum + r.marks, 0);
      const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
      // SGPA out of 10
      const sgpa = parseFloat((percentage / 10).toFixed(2));
      return { semester: sem, SGPA: sgpa };
    });
  };

  if (loading && classes.length === 0) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="h-48 bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  // Determine Class name
  const getSelectedClassName = () => {
    return classes.find((c) => c.id === selectedClass)?.name || 'Classroom';
  };

  return (
    <div className="space-y-6">
      {!activeStudent ? (
        <>
          {/* Dashboard View: List of Students */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight font-sans">
                Student Progress Center
              </h2>
              <p className="text-xs md:text-sm text-slate-400 mt-0.5">
                Analyze course grades and attendance compliance registries for your classes
              </p>
            </div>

            {/* Class Selector dropdown */}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-slate-200 px-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-20 bg-slate-800 rounded-2xl" />
              <div className="h-20 bg-slate-800 rounded-2xl" />
              <div className="h-20 bg-slate-800 rounded-2xl" />
            </div>
          ) : students.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
              <Users className="h-12 w-12 mx-auto text-slate-600 mb-3 animate-pulse" />
              <p className="font-semibold text-sm">No students registered in this class</p>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl shadow-black/10">
              <div className="px-6 py-4 bg-slate-950/40 border-b border-slate-800/80">
                <h3 className="font-bold text-white text-sm">
                  Class Roll Call — {getSelectedClassName()}
                </h3>
              </div>

              <div className="divide-y divide-slate-800/50">
                {students.map((student) => (
                  <div
                    key={student.id}
                    onClick={() => setActiveStudent(student)}
                    className="px-6 py-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-800/30 transition-colors duration-200 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-center text-indigo-400 group-hover:border-indigo-500/30 transition-colors">
                        <User className="h-4 w-4" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-semibold text-white text-sm group-hover:text-indigo-400 transition-colors">
                          {student.full_name}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono">{student.roll_no} • {student.email}</p>
                      </div>
                    </div>
                    
                    <ChevronRight className="h-5 w-5 text-slate-600 group-hover:text-indigo-400 transition-colors" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Detailed analytics view for the active student */}
          <button
            onClick={() => setActiveStudent(null)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Class list</span>
          </button>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
            <div className="border-b border-slate-800/60 pb-5">
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                {activeStudent.full_name}
              </h2>
              <p className="text-xs text-slate-500 font-mono mt-1">
                Roll No: <b>{activeStudent.roll_no}</b> • Branch: <b>{activeStudent.branch}</b> • Year: <b>{activeStudent.year}</b>
              </p>
            </div>

            {detailLoading ? (
              <div className="animate-pulse space-y-4 py-8">
                <div className="h-32 bg-slate-800 rounded-2xl" />
                <div className="h-64 bg-slate-800 rounded-2xl" />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Stats Summary Panel */}
                <div className="lg:col-span-1 space-y-6">
                  {/* Attendance Stats Card */}
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-5 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-indigo-400" />
                      <span>Class Attendance</span>
                    </h4>
                    
                    {(() => {
                      const rate = calculateAttendanceRate(studentAttendance);
                      return (
                        <div>
                          <p className="text-3xl font-extrabold text-white">{rate.toFixed(1)}%</p>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border mt-2 inline-block ${
                            rate >= 75
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                          }`}>
                            {rate >= 75 ? 'Compliant' : 'Risk of Deberment'}
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Grades Statements */}
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-5 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-indigo-400" />
                      <span>Assessments Statement</span>
                    </h4>

                    {studentResults.length === 0 ? (
                      <p className="text-xs text-slate-600 italic">No grading statements available.</p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {studentResults.map((res) => (
                          <div key={res.id} className="flex justify-between items-center text-xs py-1 border-b border-slate-800/40 last:border-0">
                            <span className="text-slate-400 font-medium truncate max-w-[120px]">{res.subject}</span>
                            <span className="font-bold text-slate-200">{res.marks}/{res.max_marks}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Grade progress Recharts chart */}
                <div className="lg:col-span-2 bg-slate-950/40 border border-slate-800/80 rounded-2xl p-5 md:p-6 flex flex-col justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-6">
                    <BarChart2 className="h-4 w-4 text-indigo-400" />
                    <span>SGPA Performance Progression</span>
                  </h4>

                  {mounted && studentResults.length > 0 ? (
                    <div className="h-60 w-full text-xs font-semibold">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={getRechartsGradeData(studentResults)}
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="semester" stroke="#64748b" />
                          <YAxis domain={[0, 10]} stroke="#64748b" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              border: '1px solid #334155',
                              borderRadius: '12px',
                              color: '#f8fafc',
                            }}
                          />
                          <Bar
                            name="SGPA Progress"
                            dataKey="SGPA"
                            fill="#6366f1"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={40}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-600 text-xs">
                      No enough academic marks cards to project grade charts.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
