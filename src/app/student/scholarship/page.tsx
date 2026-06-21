'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Scholarship } from '@/lib/mockData';
import { GraduationCap, Upload, FileText, CheckCircle2, ShieldCheck, Clock, XCircle } from 'lucide-react';

export default function StudentScholarshipPage() {
  const { user, showToast } = useAuth();
  const [scholarship, setScholarship] = useState<Scholarship | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    async function fetchScholarship() {
      if (!user?.studentProfile?.id) return;
      try {
        const { data, error } = await supabase
          .from('scholarships')
          .select('*')
          .eq('student_id', user.studentProfile.id);

        if (error) {
          showToast(error.message, 'error');
        } else if (data && data.length > 0) {
          setScholarship(data[0]);
        }
      } catch (err: any) {
        showToast(err.message || 'Error fetching scholarship info', 'error');
      } finally {
        setLoading(false);
      }
    }

    fetchScholarship();
  }, [user, showToast]);

  const handleSimulatedUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !user?.studentProfile?.id) return;
    const file = e.target.files[0];
    if (file.type !== 'application/pdf') {
      showToast('Only PDF documents are allowed.', 'error');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    // Simulate upload timer
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 25;
      });
    }, 300);

    setTimeout(async () => {
      try {
        const { data, error } = await supabase
          .from('scholarships')
          .insert({
            student_id: user.studentProfile!.id,
            status: 'pending',
            document_url: `/documents/${file.name}`,
          })
          .select()
          .single();

        if (error) {
          showToast(error.message, 'error');
        } else {
          setScholarship({
            id: data?.id || Math.random().toString(),
            student_id: user.studentProfile!.id,
            status: 'pending',
            document_url: `/documents/${file.name}`,
            applied_at: new Date().toISOString(),
          });
          showToast('Scholarship application submitted successfully!', 'success');
        }
      } catch (err: any) {
        showToast(err.message || 'Failed to submit application', 'error');
      } finally {
        setUploading(false);
      }
    }, 1500);
  };

  const getStatusBadge = (status: 'pending' | 'approved' | 'rejected') => {
    switch (status) {
      case 'approved':
        return (
          <div className="flex items-center gap-2 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl">
            <CheckCircle2 className="h-6 w-6 shrink-0" />
            <div>
              <p className="font-bold text-sm">Application Approved</p>
              <p className="text-xs text-slate-400 mt-0.5">Your tuition waiver has been credited to your subscriptions fee account.</p>
            </div>
          </div>
        );
      case 'pending':
        return (
          <div className="flex items-center gap-2 p-4 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl">
            <Clock className="h-6 w-6 shrink-0" />
            <div>
              <p className="font-bold text-sm">Review Pending</p>
              <p className="text-xs text-slate-400 mt-0.5">Your application documents are currently undergoing review by administration officers.</p>
            </div>
          </div>
        );
      case 'rejected':
        return (
          <div className="flex items-center gap-2 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl">
            <XCircle className="h-6 w-6 shrink-0" />
            <div>
              <p className="font-bold text-sm">Application Rejected</p>
              <p className="text-xs text-slate-400 mt-0.5">Please check rejection reasons and re-upload correct proofs if applicable.</p>
            </div>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded w-1/4" />
        <div className="h-48 bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Tuition Scholarships</h2>
        <p className="text-xs md:text-sm text-slate-400 mt-0.5">Apply for academic fee concessions and track verification audits</p>
      </div>

      {scholarship ? (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Application Status</h3>
          {getStatusBadge(scholarship.status)}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8 text-sky-400" />
              <div>
                <p className="font-semibold text-sm text-white">Uploaded Document Proof</p>
                <p className="text-xs text-slate-500 font-medium">Applied on: {new Date(scholarship.applied_at).toLocaleDateString()}</p>
              </div>
            </div>
            {scholarship.document_url && (
              <a
                href="#"
                onClick={(e) => { e.preventDefault(); alert('Simulated document downloading...'); }}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors"
              >
                View PDF
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form / Document Drop Box */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-center">
            <h3 className="font-bold text-white mb-2">Submit Scholarship Application</h3>
            <p className="text-xs text-slate-400 mb-6">
              Upload your consolidated income certificate and previous term grade card in a single PDF.
            </p>

            {!uploading ? (
              <label className="border-2 border-dashed border-slate-800 hover:border-sky-500/50 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 bg-slate-950/20">
                <Upload className="h-10 w-10 text-slate-500 mb-3" />
                <span className="text-sm font-bold text-slate-300">Click to Upload PDF File</span>
                <span className="text-xs text-slate-500 mt-1">Maximum file size: 5 MB</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleSimulatedUpload}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-950/10">
                <div className="h-8 w-8 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin mb-4" />
                <p className="text-sm font-bold text-slate-300">Uploading Document Proof...</p>
                <div className="h-2 w-48 bg-slate-800 rounded-full overflow-hidden mt-3">
                  <div className="h-full bg-sky-500 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Eligibility sidebar info */}
          <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800/60 pb-3">
              <ShieldCheck className="h-5 w-5 text-sky-400" />
              <h3 className="font-bold text-white text-sm">Eligibility Criteria</h3>
            </div>
            
            <ul className="space-y-3 text-xs text-slate-400 leading-relaxed list-disc pl-4">
              <li>
                <b>Attendance compliance:</b> Must hold &gt;= 75% overall lectures presence.
              </li>
              <li>
                <b>Academic standing:</b> Must secure &gt;= 7.0 SGPA in previous term examinations with zero active backlogs.
              </li>
              <li>
                <b>Annual Income limit:</b> Combined household annual incomes must be below ₹2.5 Lakhs (Govt certification required).
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
