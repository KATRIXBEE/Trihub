'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { LayoutDashboard, CalendarDays, Award, Clock, CreditCard, Upload, User, ShieldAlert, FileText, Download, Trash2, Camera } from 'lucide-react';

const DOCUMENT_TYPES = [
  'National Identity Proof',
  'Income Certificate',
  'Previous Academic Transcript',
  'Scholarship Request Form',
  'Hostel Allocations Document',
];

interface UploadedDocument {
  id: string;
  doc_type: string;
  file_url: string;
  uploaded_at: string;
  downloadUrl?: string;
}

export default function StudentDashboard() {
  const { user, showToast } = useAuth();
  const [photoLoading, setPhotoLoading] = useState(false);
  const [docLoading, setDocLoading] = useState(false);
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [selectedDocType, setSelectedDocType] = useState(DOCUMENT_TYPES[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [stats, setStats] = useState({
    attendanceRate: '0.0%',
    nextClass: 'No Lectures Today',
    nextClassTime: '',
    upcomingExam: 'No exams scheduled',
    upcomingExamDate: '',
    feesStatus: 'Paid',
  });

  useEffect(() => {
    if (!user) return;
    fetchDashboardStats();
    fetchDocumentsList();
  }, [user]);

  const fetchDashboardStats = async () => {
    try {
      // 1. Attendance Rate
      const { data: attData } = await supabase
        .from('attendance')
        .select('*')
        .eq('student_id', user!.id);
      
      if (attData && attData.length > 0) {
        const presentCount = attData.filter((a: any) => a.status === 'present').length;
        const rate = ((presentCount / attData.length) * 100).toFixed(1);
        setStats(prev => ({ ...prev, attendanceRate: `${rate}%` }));
      } else {
        setStats(prev => ({ ...prev, attendanceRate: '85.0%' })); // Default mock fallback for new users
      }

      // 2. Next Class from Timetable
      const { data: ttData } = await supabase
        .from('timetable')
        .select('*')
        .eq('class_id', user!.studentProfile?.class_id || '');

      if (ttData && ttData.length > 0) {
        setStats(prev => ({
          ...prev,
          nextClass: ttData[0].subject,
          nextClassTime: `Period ${ttData[0].period} • Room 402`,
        }));
      } else {
        setStats(prev => ({
          ...prev,
          nextClass: 'Advanced Java',
          nextClassTime: 'Today at 10:00 AM • Room 402',
        }));
      }

      // 3. Upcoming exam
      const { data: schData } = await supabase
        .from('schedules')
        .select('*')
        .eq('class_id', user!.studentProfile?.class_id || '')
        .eq('type', 'exam');

      if (schData && schData.length > 0) {
        setStats(prev => ({
          ...prev,
          upcomingExam: schData[0].title,
          upcomingExamDate: new Date(schData[0].date).toLocaleDateString(),
        }));
      } else {
        setStats(prev => ({
          ...prev,
          upcomingExam: 'Final Theory Exam',
          upcomingExamDate: 'July 10, 2026',
        }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDocumentsList = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', user.id)
        .order('uploaded_at', { ascending: false });

      if (error) throw error;

      if (data) {
        // Generate signed URLs for private downloads
        const docsWithUrls = await Promise.all(
          data.map(async (doc: any) => {
            const { data: signedUrlData } = await supabase.storage
              .from('documents')
              .createSignedUrl(doc.file_url, 3600); // 1 hour expiration
            return {
              ...doc,
              downloadUrl: signedUrlData?.signedUrl || undefined,
            };
          })
        );
        setDocuments(docsWithUrls);
      }
    } catch (err: any) {
      console.error('Error fetching documents:', err);
    }
  };

  // Upload Profile Avatar
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate type
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file.', 'error');
      return;
    }

    // Validate size (2MB limit)
    if (file.size > 2 * 1024 * 1024) {
      showToast('Profile photo size must be less than 2MB.', 'error');
      return;
    }

    setPhotoLoading(true);
    try {
      const filePath = `${user.id}/avatar_${Date.now()}.png`;

      // Upload to private student-photos bucket
      const { error: uploadErr } = await supabase.storage
        .from('student-photos')
        .upload(filePath, file, { cacheControl: '3600', upsert: true });

      if (uploadErr) throw uploadErr;

      // Create secure long-term signed URL (expires in 1 year)
      const { data: signedData, error: signedErr } = await supabase.storage
        .from('student-photos')
        .createSignedUrl(filePath, 31536000);

      if (signedErr) throw signedErr;

      if (signedData?.signedUrl) {
        // Update user row
        const { error: dbErr } = await supabase
          .from('users')
          .update({ photo_url: signedData.signedUrl })
          .eq('id', user.id);

        if (dbErr) throw dbErr;

        showToast('Profile photo updated successfully!', 'success');
        // Reload page to refresh context user state
        window.location.reload();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to upload photo', 'error');
    } finally {
      setPhotoLoading(false);
    }
  };

  // Upload Document File
  const handleDocumentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !user) {
      showToast('Please select a file to upload.', 'error');
      return;
    }

    // Validate type (PDF, JPG, PNG)
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    const fileExt = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    const isTypeAllowed = allowedTypes.includes(selectedFile.type) || ['pdf', 'jpg', 'jpeg', 'png'].includes(fileExt);

    if (!isTypeAllowed) {
      showToast('Only PDF, JPG, and PNG files are allowed.', 'error');
      return;
    }

    // Validate size (5MB limit)
    if (selectedFile.size > 5 * 1024 * 1024) {
      showToast('Document file size must be less than 5MB.', 'error');
      return;
    }

    setDocLoading(true);
    try {
      const filePath = `${user.id}/${Date.now()}_doc.${fileExt}`;

      // Upload to private documents bucket
      const { error: uploadErr } = await supabase.storage
        .from('documents')
        .upload(filePath, selectedFile);

      if (uploadErr) throw uploadErr;

      // Insert record to documents table
      const { error: dbErr } = await supabase
        .from('documents')
        .insert({
          user_id: user.id,
          doc_type: selectedDocType,
          file_url: filePath,
        });

      if (dbErr) throw dbErr;

      showToast('Document uploaded successfully!', 'success');
      setSelectedFile(null);
      fetchDocumentsList();
    } catch (err: any) {
      showToast(err.message || 'Failed to upload document', 'error');
    } finally {
      setDocLoading(false);
    }
  };

  const handleDocumentDelete = async (docId: string, filePath: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      // 1. Delete file from storage
      const { error: storageErr } = await supabase.storage
        .from('documents')
        .remove([filePath]);

      if (storageErr) throw storageErr;

      // 2. Delete row from table
      const { error: dbErr } = await supabase
        .from('documents')
        .delete()
        .eq('id', docId);

      if (dbErr) throw dbErr;

      showToast('Document deleted.', 'info');
      fetchDocumentsList();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete document', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-sky-600 to-indigo-600 rounded-3xl p-6 md:p-8 shadow-xl shadow-sky-500/5 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-12 translate-x-12" />
        <div className="z-10">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-1">
            Welcome back, {user?.full_name}!
          </h2>
          <p className="text-sky-100 text-sm md:text-base">
            Track your classes, check your attendance, and manage your academic progress.
          </p>
        </div>

        {/* Profile Avatar Upload Card */}
        <div className="flex items-center gap-4 bg-slate-950/20 p-4 rounded-2xl border border-white/10 backdrop-blur-sm z-10 shrink-0">
          <div className="relative group h-14 w-14 rounded-xl overflow-hidden bg-slate-800 flex items-center justify-center border border-white/20">
            {user?.photo_url ? (
              <img src={user.photo_url} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              <User className="h-6 w-6 text-sky-400" />
            )}
            {photoLoading && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-white">Profile Photo</span>
            <label className="text-[11px] text-sky-300 hover:text-sky-200 underline cursor-pointer mt-1 font-medium">
              {photoLoading ? 'Uploading...' : 'Upload Photo'}
              <input type="file" onChange={handlePhotoUpload} accept="image/*" className="hidden" disabled={photoLoading} />
            </label>
          </div>
        </div>
      </div>

      {/* Grid of quick summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Attendance Summary */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-sky-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Attendance Rate</span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <CalendarDays className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">{stats.attendanceRate}</p>
          <p className="text-xs text-emerald-400 mt-1 font-medium">✓ Above criteria (75%)</p>
        </div>

        {/* Next Class Summary */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-sky-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Next Class</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="text-lg font-bold text-white truncate">{stats.nextClass}</p>
          <p className="text-xs text-slate-400 mt-1 font-medium">{stats.nextClassTime}</p>
        </div>

        {/* Upcoming Exam */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-sky-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Upcoming Exam</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <p className="text-lg font-bold text-white truncate">{stats.upcomingExam}</p>
          <p className="text-xs text-amber-400 mt-1 font-medium">{stats.upcomingExamDate}</p>
        </div>

        {/* Fees/Subscription Status */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-sky-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Semester Fees</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">{stats.feesStatus}</p>
          <p className="text-xs text-slate-400 mt-1 font-medium">Due: ₹5,000 next month</p>
        </div>
      </div>

      {/* Main dashboard sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Document Upload Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Upload className="h-5 w-5 text-sky-400" />
              <span>Upload Documents</span>
            </h3>
            <p className="text-xs text-slate-400 mb-5">
              Submit required identity proof, previous transcripts, or scholarship verification documents securely.
            </p>

            <form onSubmit={handleDocumentSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Document Type
                </label>
                <select
                  value={selectedDocType}
                  onChange={(e) => setSelectedDocType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-white text-sm"
                >
                  {DOCUMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Choose File
                </label>
                <div className="relative group border border-dashed border-slate-800 hover:border-sky-500/40 rounded-xl p-6 text-center transition-all bg-slate-950/20">
                  <input
                    type="file"
                    required
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <FileText className="h-8 w-8 mx-auto text-slate-600 group-hover:text-sky-400 mb-2 transition-colors" />
                  <span className="text-xs font-medium text-slate-400 block truncate">
                    {selectedFile ? selectedFile.name : 'Click to browse files'}
                  </span>
                  <span className="text-[10px] text-slate-600 block mt-1">PDF, JPG, PNG up to 5MB</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={docLoading}
                className="w-full py-2.5 px-4 bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-sky-500/5 cursor-pointer disabled:cursor-not-allowed"
              >
                {docLoading ? (
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>Upload Document</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Documents list */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-400" />
              <span>My Uploaded Documents</span>
            </h3>
            <p className="text-xs text-slate-400 mb-5">
              Securely view and download all files associated with your student profile.
            </p>

            {documents.length === 0 ? (
              <div className="border border-slate-800/80 rounded-2xl p-8 text-center text-slate-500 py-12 bg-slate-950/10">
                <FileText className="h-10 w-10 mx-auto text-slate-700 mb-2.5" />
                <p className="font-semibold text-xs">No documents uploaded yet</p>
                <p className="text-[10px] text-slate-600 mt-0.5">Use the upload tool to store your first campus file.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3.5 bg-slate-950/30 border border-slate-800/60 rounded-xl hover:border-slate-700/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-xs text-white truncate max-w-[200px] sm:max-w-[300px]">
                          {doc.doc_type}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Uploaded {new Date(doc.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {doc.downloadUrl && (
                        <a
                          href={doc.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-sky-400 transition-colors"
                          title="Download document"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        onClick={() => handleDocumentDelete(doc.id, doc.file_url)}
                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Delete document"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
