'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Result } from '@/lib/mockData';
import { Award, Download, FileText, ChevronDown, ChevronUp } from 'lucide-react';

export default function StudentResultsPage() {
  const { user, showToast } = useAuth();
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSemesters, setExpandedSemesters] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function fetchResults() {
      if (!user?.studentProfile?.id) return;
      try {
        const { data, error } = await supabase
          .from('results')
          .select('*')
          .eq('student_id', user.studentProfile.id);

        if (error) {
          showToast(error.message, 'error');
        } else if (data) {
          setResults(data);
          
          // Expand all semesters by default
          const sems = Array.from(new Set(data.map((r: any) => r.semester))) as string[];
          const expansions: Record<string, boolean> = {};
          sems.forEach((s) => {
            expansions[s] = true;
          });
          setExpandedSemesters(expansions);
        }
      } catch (err: any) {
        showToast(err.message || 'Error fetching results', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
  }, [user, showToast]);

  const handlePrint = () => {
    window.print();
  };

  const getSemesterLabel = (sem: any) => {
    if (typeof sem === 'number') {
      return `Semester ${sem}`;
    }
    if (typeof sem === 'string' && !isNaN(Number(sem))) {
      return `Semester ${sem}`;
    }
    return sem;
  };

  const toggleSemester = (sem: any) => {
    setExpandedSemesters((prev) => ({
      ...prev,
      [sem]: !prev[sem],
    }));
  };

  // Helper to determine Grade from marks percentage
  const getGrade = (pct: number) => {
    if (pct >= 90) return { grade: 'O', text: 'Outstanding', color: 'text-emerald-400 bg-emerald-500/10' };
    if (pct >= 80) return { grade: 'A+', text: 'Excellent', color: 'text-sky-400 bg-sky-500/10' };
    if (pct >= 70) return { grade: 'A', text: 'Very Good', color: 'text-indigo-400 bg-indigo-500/10' };
    if (pct >= 60) return { grade: 'B+', text: 'Good', color: 'text-amber-400 bg-amber-500/10' };
    if (pct >= 50) return { grade: 'B', text: 'Above Average', color: 'text-slate-400 bg-slate-500/10' };
    if (pct >= 40) return { grade: 'C', text: 'Pass', color: 'text-slate-400 bg-slate-500/10' };
    return { grade: 'F', text: 'Fail', color: 'text-rose-400 bg-rose-500/10' };
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 bg-slate-800 rounded w-1/4" />
          <div className="h-10 bg-slate-800 rounded-xl w-32" />
        </div>
        <div className="h-48 bg-slate-800 rounded-2xl" />
        <div className="h-48 bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  // Group results by Semester
  const semesters = Array.from(new Set(results.map((r) => r.semester))).sort();

  return (
    <div className="space-y-6">
      {/* 1. Official Transcript Header (Visible ONLY during print layout) */}
      <div className="hidden print:block p-8 border-b-2 border-slate-900 mb-8">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-extrabold tracking-widest text-black">TRIHUB</h1>
          <p className="text-xs uppercase font-semibold text-slate-700">Pune Campus, Maharashtra, India</p>
          <h2 className="text-sm font-bold border-y border-slate-300 py-1.5 mt-4 tracking-wider text-black">
            OFFICIAL TRANSCRIPT OF ACADEMIC RECORD
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6 text-xs text-black">
          <div>
            <p><b>Student Name:</b> {user?.full_name}</p>
            <p><b>Roll Number:</b> {user?.studentProfile?.roll_no}</p>
          </div>
          <div>
            <p><b>Branch:</b> {user?.studentProfile?.branch}</p>
            <p><b>Academic Year:</b> {user?.studentProfile?.year}</p>
          </div>
        </div>
      </div>

      {/* Page Header (Hidden during print layout) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Academic Results</h2>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">Semester-wise examination records and SGPA transcripts</p>
        </div>

        <button
          onClick={handlePrint}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer shadow-lg shadow-sky-500/10"
        >
          <Download className="h-4 w-4" />
          <span>Download Transcript</span>
        </button>
      </div>

      {/* Semesters accordions */}
      {semesters.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 py-12">
          <FileText className="h-12 w-12 mx-auto text-slate-600 mb-3" />
          <p className="font-semibold text-sm">No exam records found</p>
          <p className="text-xs text-slate-600 mt-1">Results will be listed once semester exams are graded by instructors.</p>
        </div>
      ) : (
        <div className="space-y-6 print-container">
          {semesters.map((sem) => {
            const semResults = results.filter((r) => r.semester === sem);
            const totalMaxMarks = semResults.reduce((acc, r) => acc + r.max_marks, 0);
            const totalObtainedMarks = semResults.reduce((acc, r) => acc + r.marks, 0);
            const overallPercentage = totalMaxMarks > 0 ? (totalObtainedMarks / totalMaxMarks) * 100 : 0;
            
            // Calculate a simple simulated SGPA (max 10)
            const sgpa = (overallPercentage / 10).toFixed(2);
            const isExpanded = !!expandedSemesters[sem];

            return (
              <div
                key={sem}
                className="bg-slate-900 border border-slate-800/80 rounded-2xl overflow-hidden print-container shadow-lg shadow-black/10 transition-all duration-200"
              >
                {/* Accordion Trigger (No-Print headers) */}
                <div
                  onClick={() => toggleSemester(sem)}
                  className="flex items-center justify-between px-6 py-4 bg-slate-950/60 border-b border-slate-800/60 cursor-pointer select-none no-print"
                >
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-sky-400" />
                    <h3 className="font-bold text-white text-sm md:text-base">{getSemesterLabel(sem)} Summary</h3>
                  </div>

                  <div className="flex items-center gap-4 text-xs md:text-sm font-semibold">
                    <span className="text-slate-400">SGPA: <b className="text-sky-400">{sgpa}</b></span>
                    <span className="text-slate-400">Marks: <b className="text-white">{totalObtainedMarks}/{totalMaxMarks}</b></span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
                  </div>
                </div>

                {/* Print Title (Shows ONLY on Paper/PDF print) */}
                <div className="hidden print:block px-4 py-3 bg-slate-100 border-y border-slate-300 mb-2 mt-4">
                  <div className="flex justify-between items-center text-xs font-bold text-black">
                    <span>{getSemesterLabel(sem)} - GRADUATION STATEMENT</span>
                    <span>SGPA: {sgpa} (Grade: {getGrade(overallPercentage).grade})</span>
                  </div>
                </div>

                {/* Table Data */}
                {isExpanded && (
                  <div className="p-4 md:p-6 print:p-0">
                    <table className="w-full text-left text-xs md:text-sm print-table border-collapse rounded-xl overflow-hidden">
                      <thead>
                        <tr className="bg-slate-950 border-b border-slate-800/80 text-slate-400 print:bg-slate-100 print:text-black">
                          <th className="p-4 font-semibold">Subject Course</th>
                          <th className="p-4 font-semibold text-center w-[120px]">Marks Obtained</th>
                          <th className="p-4 font-semibold text-center w-[100px]">Max Marks</th>
                          <th className="p-4 font-semibold text-center w-[100px]">Percentage</th>
                          <th className="p-4 font-semibold text-center w-[100px]">Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {semResults.map((res) => {
                          const pct = (res.marks / res.max_marks) * 100;
                          const { grade, text, color } = getGrade(pct);
                          return (
                            <tr key={res.id} className="border-b border-slate-800/40 hover:bg-slate-900/20 print:border-slate-200">
                              <td className="p-4 font-medium text-slate-200 print:text-black">{res.subject}</td>
                              <td className="p-4 text-center font-bold text-white print:text-black">{res.marks}</td>
                              <td className="p-4 text-center text-slate-400 print:text-black">{res.max_marks}</td>
                              <td className="p-4 text-center text-slate-300 print:text-black">{pct.toFixed(0)}%</td>
                              <td className="p-4 text-center font-bold print:text-black">
                                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${color} print:bg-transparent print:text-black`}>
                                  {grade}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
