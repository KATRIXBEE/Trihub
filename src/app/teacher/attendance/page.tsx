'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Student, Attendance, CollegeClass } from '@/lib/mockData';
import { ClipboardList, Check, AlertCircle, Save } from 'lucide-react';

export default function TeacherAttendancePage() {
  const { user, showToast } = useAuth();
  
  // Selectors State
  const [classes, setClasses] = useState<CollegeClass[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Data States
  const [students, setStudents] = useState<(Student & { full_name: string })[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, 'present' | 'absent'>>({});

  // UI States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load teacher assigned classes and subjects
  useEffect(() => {
    async function loadMetadata() {
      if (!user?.teacherProfile) return;
      try {
        const { data: classesData, error: classErr } = await supabase
          .from('classes')
          .select('*')
          .in('id', user.teacherProfile.assigned_classes);

        if (classErr) throw classErr;

        if (classesData) {
          setClasses(classesData);
          if (classesData.length > 0) {
            setSelectedClass(classesData[0].id);
          }
        }
        
        if (user.teacherProfile.subjects.length > 0) {
          setSelectedSubject(user.teacherProfile.subjects[0]);
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading class metadata', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadMetadata();
  }, [user, showToast]);

  // Load students and existing attendance when selection changes
  useEffect(() => {
    async function loadClassData() {
      if (!selectedClass || !selectedSubject || !selectedDate) return;
      setLoading(true);
      try {
        // 1. Fetch students in this class
        const { data: studentsData, error: stdErr } = await supabase
          .from('students')
          .select('*')
          .eq('class_id', selectedClass);

        if (stdErr) throw stdErr;

        // Fetch user names for these students
        if (studentsData && studentsData.length > 0) {
          const studentUserIds = studentsData.map((s: any) => s.id);
          const { data: usersData, error: usrErr } = await supabase
            .from('users')
            .select('id, full_name')
            .in('id', studentUserIds);

          if (usrErr) throw usrErr;

          const joinedStudents = studentsData.map((s: any) => {
            const u = usersData?.find((usr: any) => usr.id === s.id);
            return {
              ...s,
              full_name: u ? u.full_name : 'Unknown Student',
            };
          });

          // Sort students by roll number
          joinedStudents.sort((a: any, b: any) => a.roll_no.localeCompare(b.roll_no));
          setStudents(joinedStudents);

          // 2. Fetch existing attendance records on this date
          const studentIds = studentsData.map((s: any) => s.id);
          const { data: attData, error: attErr } = await supabase
            .from('attendance')
            .select('*')
            .eq('subject', selectedSubject)
            .eq('date', selectedDate)
            .in('student_id', studentIds);

          if (attErr) throw attErr;

          setAttendanceRecords(attData || []);

          // Construct attendance map: studentProfile.id -> present/absent
          const map: Record<string, 'present' | 'absent'> = {};
          
          // Seed defaults (all present)
          joinedStudents.forEach((s: any) => {
            map[s.id] = 'present';
          });
          // Apply existing records
          attData?.forEach((record: any) => {
            map[record.student_id] = record.status;
          });

          setAttendanceMap(map);
        } else {
          setStudents([]);
          setAttendanceRecords([]);
          setAttendanceMap({});
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading classroom records', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadClassData();
  }, [selectedClass, selectedSubject, selectedDate, showToast]);

  const handleToggle = (studentId: string, status: 'present' | 'absent') => {
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAll = (status: 'present' | 'absent') => {
    const updated = { ...attendanceMap };
    students.forEach((s) => {
      updated[s.id] = status;
    });
    setAttendanceMap(updated);
  };

  const handleSaveAttendance = async () => {
    setSaving(true);
    try {
      // Loop over students and upsert record
      const operations = students.map(async (student) => {
        const status = attendanceMap[student.id];
        const existing = attendanceRecords.find((r) => r.student_id === student.id);

        if (existing) {
          // Update
          return supabase
            .from('attendance')
            .update({ status })
            .eq('id', existing.id);
        } else {
          // Insert
          return supabase
            .from('attendance')
            .insert({
              student_id: student.id,
              subject: selectedSubject,
              date: selectedDate,
              status,
            });
        }
      });

      const results = await Promise.all(operations);
      const firstError = results.find((r) => r.error);

      if (firstError?.error) {
        showToast(firstError.error.message, 'error');
      } else {
        showToast('Attendance registry saved successfully!', 'success');
        
        // Refresh records to capture new ids
        const studentIds = students.map((s: any) => s.id);
        const { data } = await supabase
          .from('attendance')
          .select('*')
          .eq('subject', selectedSubject)
          .eq('date', selectedDate)
          .in('student_id', studentIds);
        if (data) setAttendanceRecords(data);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to save attendance', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector Filters Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/10">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
          <ClipboardList className="h-4 w-4 text-indigo-400" />
          <span>Attendance Registry Controls</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Class Select */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Class Room
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.branch})
                </option>
              ))}
            </select>
          </div>

          {/* Subject Select */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Assigned Course
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
            >
              {user?.teacherProfile?.subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Date Selector */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
            />
          </div>
        </div>
      </div>

      {/* Registry Student List Table */}
      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-slate-800 rounded-xl" />
          <div className="h-48 bg-slate-800 rounded-2xl" />
        </div>
      ) : students.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
          <AlertCircle className="h-12 w-12 mx-auto text-slate-600 mb-3" />
          <p className="font-semibold text-sm">No students registered in this class</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl shadow-black/10">
          {/* Quick Actions Header */}
          <div className="px-6 py-4 bg-slate-950/40 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-bold text-white text-sm">
              Student Register ({students.length} enrolled)
            </h3>
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleMarkAll('present')}
                className="py-1.5 px-3 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => handleMarkAll('absent')}
                className="py-1.5 px-3 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Mark All Absent
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-950/20 border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="p-4 w-[150px]">Roll No</th>
                  <th className="p-4">Student Name</th>
                  <th className="p-4 text-center w-[200px]">Attendance Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const status = attendanceMap[student.id] || 'present';
                  return (
                    <tr key={student.id} className="border-b border-slate-800/40 hover:bg-slate-900/10">
                      <td className="p-4 font-mono font-bold text-slate-300">{student.roll_no}</td>
                      <td className="p-4 font-semibold text-white">{student.full_name}</td>
                      <td className="p-4 text-center">
                        <div className="inline-flex rounded-xl p-0.5 bg-slate-950 border border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleToggle(student.id, 'present')}
                            className={`py-1 px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all duration-200 cursor-pointer ${
                              status === 'present'
                                ? 'bg-emerald-600 text-white shadow-md'
                                : 'text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                            <span>Present</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggle(student.id, 'absent')}
                            className={`py-1 px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all duration-200 cursor-pointer ${
                              status === 'absent'
                                ? 'bg-rose-600 text-white shadow-md'
                                : 'text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            <span>Absent</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Submit Action Bar */}
          <div className="p-4 bg-slate-950/30 border-t border-slate-800/60 flex justify-end">
            <button
              onClick={handleSaveAttendance}
              disabled={saving}
              className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-indigo-600/50 text-white rounded-xl font-semibold text-xs flex items-center gap-2 transition-all duration-200 cursor-pointer shadow-md shadow-indigo-600/5"
            >
              {saving ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Attendance</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
