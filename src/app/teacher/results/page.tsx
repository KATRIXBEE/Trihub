'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Student, Result, CollegeClass } from '@/lib/mockData';
import { Award, AlertCircle, Save, Plus } from 'lucide-react';

export default function TeacherResultsPage() {
  const { user, showToast } = useAuth();
  
  // Selector states
  const [classes, setClasses] = useState<CollegeClass[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('Semester 5');

  // Input Config States
  const [maxMarks, setMaxMarks] = useState(100);

  // Data states
  const [students, setStudents] = useState<(Student & { full_name: string })[]>([]);
  const [resultsRecords, setResultsRecords] = useState<Result[]>([]);
  const [marksMap, setMarksMap] = useState<Record<string, number>>({});

  // UI States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const semestersList = ['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6'];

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
        showToast(err.message || 'Error loading metadata', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadMetadata();
  }, [user, showToast]);

  // Load students and existing results
  useEffect(() => {
    async function loadClassData() {
      if (!selectedClass || !selectedSubject || !selectedSemester) return;
      setLoading(true);
      try {
        // 1. Fetch students in this class
        const { data: studentsData, error: stdErr } = await supabase
          .from('students')
          .select('*')
          .eq('class_id', selectedClass);

        if (stdErr) throw stdErr;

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

          joinedStudents.sort((a: any, b: any) => a.roll_no.localeCompare(b.roll_no));
          setStudents(joinedStudents);

          // 2. Fetch existing results
          const studentIds = studentsData.map((s: any) => s.id);
          const { data: resData, error: resErr } = await supabase
            .from('results')
            .select('*')
            .eq('subject', selectedSubject)
            .eq('semester', parseInt(selectedSemester.replace('Semester ', '')))
            .in('student_id', studentIds);

          if (resErr) throw resErr;

          setResultsRecords(resData || []);

          // Construct marks map: studentProfile.id -> mark
          const map: Record<string, number> = {};
          joinedStudents.forEach((s: any) => {
            map[s.id] = 0; // Default marks
          });
          resData?.forEach((record: any) => {
            map[record.student_id] = record.marks;
            // Optimistically adopt max marks from first record if present
            if (record.max_marks) {
              setMaxMarks(record.max_marks);
            }
          });

          setMarksMap(map);
        } else {
          setStudents([]);
          setResultsRecords([]);
          setMarksMap({});
        }
      } catch (err: any) {
        showToast(err.message || 'Error loading classroom results', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadClassData();
  }, [selectedClass, selectedSubject, selectedSemester, showToast]);

  const handleMarkChange = (studentId: string, value: string) => {
    const val = value === '' ? 0 : Math.max(0, parseInt(value, 10));
    setMarksMap((prev) => ({
      ...prev,
      [studentId]: val,
    }));
  };

  const handleSaveResults = async () => {
    // Validation
    const invalidStudent = students.find((s) => {
      const marks = marksMap[s.id] || 0;
      return marks > maxMarks;
    });

    if (invalidStudent) {
      showToast(`Marks for ${invalidStudent.full_name} cannot exceed max marks of ${maxMarks}.`, 'error');
      return;
    }

    setSaving(true);
    try {
      const operations = students.map(async (student) => {
        const marks = marksMap[student.id] || 0;
        const existing = resultsRecords.find((r) => r.student_id === student.id);

        if (existing) {
          // Update
          return supabase
            .from('results')
            .update({ marks, max_marks: maxMarks })
            .eq('id', existing.id);
        } else {
          // Insert
          return supabase
            .from('results')
            .insert({
              student_id: student.id,
              semester: parseInt(selectedSemester.replace('Semester ', '')),
              subject: selectedSubject,
              marks,
              max_marks: maxMarks,
            });
        }
      });

      const results = await Promise.all(operations);
      const firstError = results.find((r) => r.error);

      if (firstError?.error) {
        showToast(firstError.error.message, 'error');
      } else {
        showToast('Grading spreadsheet updated successfully!', 'success');
        
        // Refresh records
        const studentIds = students.map((s: any) => s.id);
        const { data } = await supabase
          .from('results')
          .select('*')
          .eq('subject', selectedSubject)
          .eq('semester', parseInt(selectedSemester.replace('Semester ', '')))
          .in('student_id', studentIds);
        if (data) setResultsRecords(data);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to save grading sheet', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/10">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
          <Award className="h-4 w-4 text-indigo-400" />
          <span>Grading Registry Controls</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

          {/* Semester Select */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Term Semester
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
            >
              {semestersList.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>

          {/* Maximum Marks Config */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Max Marks Weightage
            </label>
            <input
              type="number"
              min={1}
              value={maxMarks}
              onChange={(e) => setMaxMarks(Math.max(1, parseInt(e.target.value, 10)))}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 px-3.5 py-2 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
            />
          </div>
        </div>
      </div>

      {/* Spreadsheet List */}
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
          <div className="px-6 py-4 bg-slate-950/40 border-b border-slate-800/80">
            <h3 className="font-bold text-white text-sm">
              Marks Sheet Spread ({students.length} students)
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-950/20 border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="p-4 w-[150px]">Roll No</th>
                  <th className="p-4">Student Name</th>
                  <th className="p-4 text-center w-[150px]">Marks Obtained</th>
                  <th className="p-4 text-center w-[100px]">Out Of</th>
                  <th className="p-4 text-center w-[100px]">Percentage</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const marks = marksMap[student.id] || 0;
                  const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
                  const isInvalid = marks > maxMarks;

                  return (
                    <tr key={student.id} className="border-b border-slate-800/40 hover:bg-slate-900/10">
                      <td className="p-4 font-mono font-bold text-slate-300">{student.roll_no}</td>
                      <td className="p-4 font-semibold text-white">{student.full_name}</td>
                      <td className="p-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            max={maxMarks}
                            value={marks}
                            onChange={(e) => handleMarkChange(student.id, e.target.value)}
                            className={`w-20 px-2 py-1.5 bg-slate-950 border text-center font-bold text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200 text-xs ${
                              isInvalid ? 'border-rose-500 ring-2 ring-rose-500/10' : 'border-slate-800'
                            }`}
                          />
                        </div>
                      </td>
                      <td className="p-4 text-center font-semibold text-slate-400">/ {maxMarks}</td>
                      <td className="p-4 text-center">
                        <span className={`font-bold text-xs px-2 py-1 rounded-lg ${
                          isInvalid ? 'text-rose-400 bg-rose-500/10' : 'text-slate-300'
                        }`}>
                          {isInvalid ? 'ERROR' : `${pct.toFixed(0)}%`}
                        </span>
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
              onClick={handleSaveResults}
              disabled={saving}
              className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-indigo-600/50 text-white rounded-xl font-semibold text-xs flex items-center gap-2 transition-all duration-200 cursor-pointer shadow-md shadow-indigo-600/5"
            >
              {saving ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Results</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
