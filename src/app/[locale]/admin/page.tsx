'use client';

import React, { useState, useEffect } from 'react';
import { Link, useRouter } from '@/i18n/routing';
import { createClient } from '@/utils/supabase/client';
import {
  Users,
  FolderOpen,
  HelpCircle,
  Download,
  LogOut,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Shield,
  ShieldAlert,
  Loader2,
  ChevronRight,
  Database
} from 'lucide-react';

interface Category {
  id: string;
  name: { hu: string; en: string };
  parent_category_id: string | null;
}

interface Question {
  id: string;
  category_id: string;
  question_text: { hu: string; en: string };
  options: { hu: string[]; en: string[] };
  correct_option_index: number;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
}

interface UserProfile {
  id: string;
  username: string;
  total_score: number;
  quizzes_played: number;
  is_admin: boolean;
  created_at: string;
}

type TabType = 'overview' | 'users' | 'categories' | 'questions' | 'export';

export default function AdminConsole() {
  const router = useRouter();
  const supabase = createClient();

  // Auth States
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [currentAdminUser, setCurrentAdminUser] = useState<any>(null);
  const [tablesMissing, setTablesMissing] = useState(false);

  // General UI States
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Data States
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);

  // Form States - Categories
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catNameHu, setCatNameHu] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catParentId, setCatParentId] = useState('');

  // Form States - Questions
  const [questionFormOpen, setQuestionFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [qCategoryId, setQCategoryId] = useState('');
  const [qDifficulty, setQDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [qPoints, setQPoints] = useState(10);
  const [qTextHu, setQTextHu] = useState('');
  const [qTextEn, setQTextEn] = useState('');
  const [qOptionsHu, setQOptionsHu] = useState(['', '', '', '']);
  const [qOptionsEn, setQOptionsEn] = useState(['', '', '', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);

  // CSV Export State
  const [exportLang, setExportLang] = useState<'hu' | 'en'>('hu');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setIsAdmin(false);
        router.replace('/login');
        return;
      }

      setCurrentAdminUser(user);

      // Check profiles is_admin
      const { data: profile, error: dbError } = await supabase
        .from('mq_profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single();

      if (dbError) {
        if (dbError.code === 'PGRST205' || dbError.message?.includes('schema cache')) {
          setTablesMissing(true);
          setIsAdmin(false);
          return;
        }
        setIsAdmin(false);
        router.replace('/');
        return;
      }

      if (!profile || !profile.is_admin) {
        setIsAdmin(false);
        router.replace('/');
        return;
      }

      setIsAdmin(true);
      setTablesMissing(false);
      fetchAllData();
    } catch (err) {
      setIsAdmin(false);
      router.replace('/login');
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // 1. Fetch categories
      const { data: catData, error: catError } = await supabase
        .from('mq_categories')
        .select('*')
        .order('id');
      if (catError) throw catError;
      setCategories(catData || []);

      // 2. Fetch questions
      const { data: qData, error: qError } = await supabase
        .from('mq_questions')
        .select('*')
        .order('id');
      if (qError) throw qError;
      setQuestions(qData || []);

      // 3. Fetch users
      const { data: userData, error: userError } = await supabase
        .from('mq_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (userError) throw userError;
      setUsers(userData || []);

    } catch (err: any) {
      setErrorMsg(err.message || 'Error fetching data from Supabase');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  // CATEGORY OPERATIONS
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCatNameHu('');
    setCatNameEn('');
    setCatParentId('');
    setCategoryFormOpen(true);
  };

  const handleOpenEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setCatNameHu(cat.name.hu);
    setCatNameEn(cat.name.en);
    setCatParentId(cat.parent_category_id || '');
    setCategoryFormOpen(true);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameHu.trim() || !catNameEn.trim()) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      name: { hu: catNameHu.trim(), en: catNameEn.trim() },
      parent_category_id: catParentId ? catParentId : null
    };

    try {
      if (editingCategory) {
        const { error } = await supabase
          .from('mq_categories')
          .update(payload)
          .eq('id', editingCategory.id);
        if (error) throw error;
        setSuccessMsg('Category updated successfully');
      } else {
        const { error } = await supabase
          .from('mq_categories')
          .insert(payload);
        if (error) throw error;
        setSuccessMsg('Category created successfully');
      }

      setCategoryFormOpen(false);
      fetchAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error saving category');
    }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category? All sub-categories and associated questions will be affected.')) return;
    
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const { error } = await supabase
        .from('mq_categories')
        .delete()
        .eq('id', id);
      if (error) throw error;
      setSuccessMsg('Category deleted successfully');
      fetchAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error deleting category');
    }
  };

  // QUESTION OPERATIONS
  const handleOpenAddQuestion = () => {
    setEditingQuestion(null);
    setQCategoryId(categories[0]?.id || '');
    setQDifficulty('easy');
    setQPoints(10);
    setQTextHu('');
    setQTextEn('');
    setQOptionsHu(['', '', '', '']);
    setQOptionsEn(['', '', '', '']);
    setQCorrectIndex(0);
    setQuestionFormOpen(true);
  };

  const handleOpenEditQuestion = (q: Question) => {
    setEditingQuestion(q);
    setQCategoryId(q.category_id);
    setQDifficulty(q.difficulty);
    setQPoints(q.points);
    setQTextHu(q.question_text.hu);
    setQTextEn(q.question_text.en);
    setQOptionsHu([...q.options.hu]);
    setQOptionsEn([...q.options.en]);
    setQCorrectIndex(q.correct_option_index);
    setQuestionFormOpen(true);
  };

  // Adjust points automatically when difficulty changes (optional helper)
  const handleDifficultyChange = (diff: 'easy' | 'medium' | 'hard') => {
    setQDifficulty(diff);
    if (diff === 'easy') setQPoints(10);
    else if (diff === 'medium') setQPoints(20);
    else if (diff === 'hard') setQPoints(30);
  };

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTextHu.trim() || !qTextEn.trim() || !qCategoryId) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      category_id: qCategoryId,
      difficulty: qDifficulty,
      points: Number(qPoints),
      question_text: { hu: qTextHu.trim(), en: qTextEn.trim() },
      options: {
        hu: qOptionsHu.map(o => o.trim()),
        en: qOptionsEn.map(o => o.trim())
      },
      correct_option_index: Number(qCorrectIndex)
    };

    try {
      if (editingQuestion) {
        const { error } = await supabase
          .from('mq_questions')
          .update(payload)
          .eq('id', editingQuestion.id);
        if (error) throw error;
        setSuccessMsg('Question updated successfully');
      } else {
        const { error } = await supabase
          .from('mq_questions')
          .insert(payload);
        if (error) throw error;
        setSuccessMsg('Question created successfully');
      }

      setQuestionFormOpen(false);
      fetchAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error saving question');
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;
    
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const { error } = await supabase
        .from('mq_questions')
        .delete()
        .eq('id', id);
      if (error) throw error;
      setSuccessMsg('Question deleted successfully');
      fetchAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error deleting question');
    }
  };

  // USER MANAGEMENT
  const toggleAdmin = async (user: UserProfile) => {
    if (user.id === currentAdminUser?.id) {
      alert('You cannot revoke admin privileges from yourself.');
      return;
    }

    if (!confirm(`Are you sure you want to ${user.is_admin ? 'revoke' : 'grant'} admin access for ${user.username || 'this user'}?`)) {
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const { error } = await supabase
        .from('mq_profiles')
        .update({ is_admin: !user.is_admin })
        .eq('id', user.id);

      if (error) throw error;
      setSuccessMsg(`Admin rights successfully ${!user.is_admin ? 'granted' : 'revoked'}`);
      fetchAllData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update user profile');
    }
  };

  // CSV EXPORT Trigger
  const triggerCsvExport = async () => {
    setExporting(true);
    setErrorMsg(null);
    try {
      const response = await fetch(`/api/admin/export-csv?lang=${exportLang}`);
      if (!response.ok) {
        throw new Error('Failed to generate export file.');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `moviequiz_questions_${exportLang}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setSuccessMsg(`CSV Export for "${exportLang.toUpperCase()}" downloaded successfully!`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to download CSV');
    } finally {
      setExporting(false);
    }
  };

  if (tablesMissing) {
    return (
      <div className="min-h-screen bg-[#1A102F] text-white flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="w-full max-w-lg bg-[#FF3B30]/10 border border-[#FF3B30]/35 rounded-3xl p-8 backdrop-blur-md shadow-[0_0_50px_rgba(255,59,48,0.15)] flex flex-col items-center">
          <ShieldAlert className="w-16 h-16 text-[#FF3B30] mb-4 animate-pulse" />
          <h2 className="text-2xl font-extrabold text-[#FF3B30] tracking-tight mb-2">Database Schema Missing</h2>
          <p className="text-sm text-zinc-300 mb-6 leading-relaxed">
            The database tables (<code className="bg-[#FF3B30]/10 px-1 rounded">mq_*</code>) were not found in this Supabase instance.
            Admin authorization checks cannot query the profiles table.
          </p>
          <div className="w-full bg-[#1A102F]/60 rounded-2xl p-5 text-left text-xs text-zinc-400 border border-zinc-800 leading-relaxed mb-6">
            <h4 className="font-bold text-white mb-2 uppercase font-mono tracking-wider">How to Fix:</h4>
            <ol className="list-decimal pl-5 flex flex-col gap-2">
              <li>Open your <strong>Supabase Dashboard</strong>.</li>
              <li>Go to the <strong>SQL Editor</strong> tab.</li>
              <li>Copy the entire content of <code className="bg-zinc-800 text-white px-1 py-0.5 rounded font-mono">supabase/schema_moviequiz.sql</code>.</li>
              <li>Paste it into the editor and click <strong>Run</strong>.</li>
              <li>Run the seeding script to set your admin accounts: <code className="bg-zinc-800 text-white px-1 py-0.5 rounded font-mono">node scripts/seed-db.js</code> in your terminal.</li>
            </ol>
          </div>
          <button 
            onClick={() => checkAdminAccess()}
            className="w-full py-3.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl border border-zinc-700/50 transition-all cursor-pointer mb-3 animate-pulse"
          >
            Retry Verification
          </button>
          <Link href="/" className="text-zinc-400 hover:text-white transition-colors text-sm font-semibold">
            Back to Homepage
          </Link>
        </div>
      </div>
    );
  }

  if (isAdmin === null) {
    return (
      <div className="min-h-screen bg-[#1A102F] text-white flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#8A2BE2] animate-spin mb-4" />
        <p className="text-zinc-400 font-mono tracking-widest text-sm">VERIFYING ADMIN STATUS...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2D1B4E] via-[#1A102F] to-[#0F0A1C] text-white flex flex-col">
      
      {/* Background Accent glow */}
      <div className="absolute top-[-20%] right-[-20%] w-[65%] h-[65%] bg-[#8A2BE2]/5 rounded-full blur-[140px] pointer-events-none"></div>
      
      {/* Header bar */}
      <header className="border-b border-[#8A2BE2]/20 bg-[#2D1B4E]/30 backdrop-blur-md px-8 py-5 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <Database className="w-7 h-7 text-[#FFB000]" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Movie<span className="text-[#FFB000]">Quiz</span> Admin
            </h1>
            <p className="text-xs text-zinc-400 font-mono">Console for User & Questions</p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-sm font-semibold">{currentAdminUser?.email}</span>
            <span className="text-xs text-[#00A86B] font-mono flex items-center gap-1 justify-end">
              <Shield className="w-3.5 h-3.5 fill-[#00A86B]/20" /> ADMIN SESSION
            </span>
          </div>

          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800/80 border border-zinc-700/50 hover:bg-zinc-700 text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="flex-1 flex flex-col md:flex-row z-10 relative">
        
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 border-r border-[#8A2BE2]/10 bg-[#1A102F]/40 p-6 flex flex-col gap-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-[#8A2BE2]/20 border border-[#8A2BE2]/30 text-white shadow-[0_0_15px_rgba(138,43,226,0.15)]'
                : 'text-zinc-400 hover:bg-[#8A2BE2]/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <Database className="w-5 h-5" />
              <span>Overview</span>
            </span>
            <ChevronRight className={`w-4 h-4 transition-transform ${activeTab === 'overview' ? 'rotate-90' : ''}`} />
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'users'
                ? 'bg-[#8A2BE2]/20 border border-[#8A2BE2]/30 text-white shadow-[0_0_15px_rgba(138,43,226,0.15)]'
                : 'text-zinc-400 hover:bg-[#8A2BE2]/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <Users className="w-5 h-5" />
              <span>User Management</span>
            </span>
            <ChevronRight className={`w-4 h-4 transition-transform ${activeTab === 'users' ? 'rotate-90' : ''}`} />
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'categories'
                ? 'bg-[#8A2BE2]/20 border border-[#8A2BE2]/30 text-white shadow-[0_0_15px_rgba(138,43,226,0.15)]'
                : 'text-zinc-400 hover:bg-[#8A2BE2]/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <FolderOpen className="w-5 h-5" />
              <span>Categories</span>
            </span>
            <ChevronRight className={`w-4 h-4 transition-transform ${activeTab === 'categories' ? 'rotate-90' : ''}`} />
          </button>

          <button
            onClick={() => setActiveTab('questions')}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'questions'
                ? 'bg-[#8A2BE2]/20 border border-[#8A2BE2]/30 text-white shadow-[0_0_15px_rgba(138,43,226,0.15)]'
                : 'text-zinc-400 hover:bg-[#8A2BE2]/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <HelpCircle className="w-5 h-5" />
              <span>Questions Database</span>
            </span>
            <ChevronRight className={`w-4 h-4 transition-transform ${activeTab === 'questions' ? 'rotate-90' : ''}`} />
          </button>

          <button
            onClick={() => setActiveTab('export')}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'export'
                ? 'bg-[#8A2BE2]/20 border border-[#8A2BE2]/30 text-white shadow-[0_0_15px_rgba(138,43,226,0.15)]'
                : 'text-zinc-400 hover:bg-[#8A2BE2]/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <Download className="w-5 h-5" />
              <span>Canva Bulk Export</span>
            </span>
            <ChevronRight className={`w-4 h-4 transition-transform ${activeTab === 'export' ? 'rotate-90' : ''}`} />
          </button>
        </aside>

        {/* Content Pane */}
        <main className="flex-1 p-8 overflow-y-auto">
          
          {/* Global Alert Banners */}
          {errorMsg && (
            <div className="bg-[#FF3B30]/10 border border-[#FF3B30]/20 text-[#FF3B30] p-4 rounded-2xl mb-6 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <div>
                <h5 className="font-bold text-sm">Action Failed</h5>
                <p className="text-xs opacity-90 mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="bg-[#00A86B]/15 border border-[#00A86B]/30 text-[#00A86B] p-4 rounded-2xl mb-6 flex items-start gap-3">
              <Check className="w-5 h-5 shrink-0" />
              <div>
                <h5 className="font-bold text-sm">Success</h5>
                <p className="text-xs opacity-90 mt-0.5">{successMsg}</p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center">
              <Loader2 className="w-10 h-10 text-[#8A2BE2] animate-spin mb-3" />
              <p className="text-zinc-400 text-sm font-mono">Fetching database records...</p>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="flex flex-col gap-8">
                  <div>
                    <h2 className="text-3xl font-extrabold tracking-tight">Dashboard Overview</h2>
                    <p className="text-zinc-400 text-sm mt-1">Real-time statistics of your MovieQuiz application.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-6 backdrop-blur-sm">
                      <span className="text-zinc-400 text-xs font-semibold uppercase tracking-wider">Total Registered Users</span>
                      <h3 className="text-4xl font-extrabold text-white mt-2">{users.length}</h3>
                      <div className="flex items-center gap-1 mt-2 text-[#00A86B] text-xs font-mono">
                        <Users className="w-3.5 h-3.5" />
                        <span>players profiles loaded</span>
                      </div>
                    </div>

                    <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-6 backdrop-blur-sm">
                      <span className="text-zinc-400 text-xs font-semibold uppercase tracking-wider">Total Categories</span>
                      <h3 className="text-4xl font-extrabold text-white mt-2">{categories.length}</h3>
                      <div className="flex items-center gap-1 mt-2 text-[#FFB000] text-xs font-mono">
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>genres/themes</span>
                      </div>
                    </div>

                    <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-6 backdrop-blur-sm">
                      <span className="text-zinc-400 text-xs font-semibold uppercase tracking-wider">Active Questions</span>
                      <h3 className="text-4xl font-extrabold text-white mt-2">{questions.length}</h3>
                      <div className="flex items-center gap-1 mt-2 text-[#8A2BE2] text-xs font-mono">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>trivia options seeded</span>
                      </div>
                    </div>

                    <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-6 backdrop-blur-sm">
                      <span className="text-zinc-400 text-xs font-semibold uppercase tracking-wider">Average High Score</span>
                      <h3 className="text-4xl font-extrabold text-white mt-2">
                        {users.length > 0
                          ? Math.round(users.reduce((acc, u) => acc + (u.total_score || 0), 0) / users.length)
                          : 0}
                      </h3>
                      <div className="flex items-center gap-1 mt-2 text-[#00A86B] text-xs font-mono">
                        <span>points per active user</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#2D1B4E]/20 border border-[#8A2BE2]/10 rounded-2xl p-6">
                    <h4 className="font-bold text-lg mb-2">Shortcuts & Quick Actions</h4>
                    <p className="text-zinc-400 text-sm mb-4">Speed up your content management flow with these tools.</p>
                    <div className="flex flex-wrap gap-4">
                      <button
                        onClick={() => { setActiveTab('questions'); handleOpenAddQuestion(); }}
                        className="px-4 py-2.5 rounded-xl bg-[#8A2BE2] hover:bg-[#9d44f2] text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Add New Question
                      </button>
                      <button
                        onClick={() => { setActiveTab('categories'); handleOpenAddCategory(); }}
                        className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Add Category
                      </button>
                      <button
                        onClick={() => setActiveTab('export')}
                        className="px-4 py-2.5 rounded-xl bg-[#00A86B] hover:bg-[#00c07a] text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4" /> Export Canva CSV
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* USERS TAB */}
              {activeTab === 'users' && (
                <div className="flex flex-col gap-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-3xl font-extrabold tracking-tight">User Management</h2>
                      <p className="text-zinc-400 text-sm mt-1">Review player scores and manage administrative permissions.</p>
                    </div>
                  </div>

                  <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl overflow-hidden backdrop-blur-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#1A102F]/80 text-zinc-400 uppercase tracking-wider text-xs border-b border-[#8A2BE2]/10 font-mono">
                          <tr>
                            <th className="px-6 py-4">Username / ID</th>
                            <th className="px-6 py-4">Quizzes Played</th>
                            <th className="px-6 py-4">Total Score</th>
                            <th className="px-6 py-4">Role</th>
                            <th className="px-6 py-4">Signed Up</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#8A2BE2]/10">
                          {users.map((user) => (
                            <tr key={user.id} className="hover:bg-[#8A2BE2]/5 transition-colors">
                              <td className="px-6 py-4">
                                <div className="font-semibold text-white">{user.username || 'Anonymous'}</div>
                                <div className="text-xs text-zinc-500 font-mono mt-0.5">{user.id}</div>
                              </td>
                              <td className="px-6 py-4 font-mono text-zinc-300">{user.quizzes_played || 0}</td>
                              <td className="px-6 py-4 font-mono font-bold text-[#FFB000]">{user.total_score || 0} pts</td>
                              <td className="px-6 py-4">
                                {user.is_admin ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFB000]/10 text-[#FFB000] border border-[#FFB000]/20 font-mono">
                                    <Shield className="w-3 h-3 fill-[#FFB000]/20" /> ADMIN
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-zinc-400 border border-zinc-700/50 font-mono">
                                    PLAYER
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                                {new Date(user.created_at).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button
                                  onClick={() => toggleAdmin(user)}
                                  disabled={user.id === currentAdminUser?.id}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    user.is_admin
                                      ? 'bg-[#FF3B30]/10 hover:bg-[#FF3B30]/20 text-[#FF3B30] border border-[#FF3B30]/20'
                                      : 'bg-[#00A86B]/10 hover:bg-[#00A86B]/20 text-[#00A86B] border border-[#00A86B]/20'
                                  } disabled:opacity-40 disabled:pointer-events-none`}
                                >
                                  {user.is_admin ? 'Revoke Admin' : 'Make Admin'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* CATEGORIES TAB */}
              {activeTab === 'categories' && (
                <div className="flex flex-col gap-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-3xl font-extrabold tracking-tight">Category Settings</h2>
                      <p className="text-zinc-400 text-sm mt-1">Configure parent categories and subcategories for the database.</p>
                    </div>
                    <button
                      onClick={handleOpenAddCategory}
                      className="px-4 py-2.5 bg-[#8A2BE2] hover:bg-[#9d44f2] text-white text-sm font-bold rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(138,43,226,0.2)] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4.5 h-4.5" />
                      <span>New Category</span>
                    </button>
                  </div>

                  {/* Add/Edit Category Modal Form Overlay */}
                  {categoryFormOpen && (
                    <div className="bg-[#2D1B4E]/40 border border-[#8A2BE2]/30 rounded-2xl p-6 mb-6 backdrop-blur-md">
                      <div className="flex items-center justify-between mb-4 border-b border-[#8A2BE2]/10 pb-3">
                        <h4 className="font-bold text-lg">{editingCategory ? 'Edit Category' : 'Create New Category'}</h4>
                        <button
                          onClick={() => setCategoryFormOpen(false)}
                          className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <form onSubmit={saveCategory} className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs uppercase font-semibold text-zinc-400 font-mono">Name (Hungarian / HU)</label>
                            <input
                              type="text"
                              value={catNameHu}
                              onChange={(e) => setCatNameHu(e.target.value)}
                              required
                              placeholder="pl. Sci-Fi, Akció"
                              className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                            />
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs uppercase font-semibold text-zinc-400 font-mono">Name (English / EN)</label>
                            <input
                              type="text"
                              value={catNameEn}
                              onChange={(e) => setCatNameEn(e.target.value)}
                              required
                              placeholder="e.g. Sci-Fi, Action"
                              className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs uppercase font-semibold text-zinc-400 font-mono">Parent Category (Optional)</label>
                          <select
                            value={catParentId}
                            onChange={(e) => setCatParentId(e.target.value)}
                            className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                          >
                            <option value="">None (Top-Level Category)</option>
                            {categories
                              .filter(c => !editingCategory || c.id !== editingCategory.id) // exclude self to prevent cycles
                              .map(c => (
                                <option key={c.id} value={c.id}>{c.name.en} ({c.name.hu})</option>
                              ))}
                          </select>
                        </div>

                        <div className="flex justify-end gap-3 mt-2 border-t border-[#8A2BE2]/10 pt-4">
                          <button
                            type="button"
                            onClick={() => setCategoryFormOpen(false)}
                            className="px-4 py-2 rounded-xl bg-zinc-800 text-sm font-semibold hover:bg-zinc-700 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-[#00A86B] hover:bg-[#00c07a] text-sm font-bold transition-colors cursor-pointer"
                          >
                            Save Category
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl overflow-hidden backdrop-blur-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#1A102F]/80 text-zinc-400 uppercase tracking-wider text-xs border-b border-[#8A2BE2]/10 font-mono">
                          <tr>
                            <th className="px-6 py-4">Hungarian Name</th>
                            <th className="px-6 py-4">English Name</th>
                            <th className="px-6 py-4">Parent Category ID</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#8A2BE2]/10">
                          {categories.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="text-center py-8 text-zinc-500 font-mono">
                                No categories found. Please seed or add.
                              </td>
                            </tr>
                          ) : (
                            categories.map((cat) => {
                              const parent = categories.find(c => c.id === cat.parent_category_id);
                              return (
                                <tr key={cat.id} className="hover:bg-[#8A2BE2]/5 transition-colors">
                                  <td className="px-6 py-4 font-semibold text-white">{cat.name.hu}</td>
                                  <td className="px-6 py-4 font-semibold text-white">{cat.name.en}</td>
                                  <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                                    {parent ? `${parent.name.en} (${parent.name.hu})` : '—'}
                                  </td>
                                  <td className="px-6 py-4 text-right flex justify-end gap-2">
                                    <button
                                      onClick={() => handleOpenEditCategory(cat)}
                                      className="p-2 hover:bg-[#8A2BE2]/10 text-zinc-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                                      title="Edit Category"
                                    >
                                      <Edit2 className="w-4.5 h-4.5" />
                                    </button>
                                    <button
                                      onClick={() => deleteCategory(cat.id)}
                                      className="p-2 hover:bg-[#FF3B30]/10 text-zinc-400 hover:text-[#FF3B30] rounded-lg transition-colors cursor-pointer"
                                      title="Delete Category"
                                    >
                                      <Trash2 className="w-4.5 h-4.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* QUESTIONS TAB */}
              {activeTab === 'questions' && (
                <div className="flex flex-col gap-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-3xl font-extrabold tracking-tight">Trivia Questions</h2>
                      <p className="text-zinc-400 text-sm mt-1">Manage localized questions, options, difficulty, and scoring weight.</p>
                    </div>
                    <button
                      onClick={handleOpenAddQuestion}
                      className="px-4 py-2.5 bg-[#8A2BE2] hover:bg-[#9d44f2] text-white text-sm font-bold rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(138,43,226,0.2)] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4.5 h-4.5" />
                      <span>New Question</span>
                    </button>
                  </div>

                  {/* Add/Edit Question Modal Overlay */}
                  {questionFormOpen && (
                    <div className="bg-[#2D1B4E]/40 border border-[#8A2BE2]/30 rounded-2xl p-6 mb-6 backdrop-blur-md">
                      <div className="flex items-center justify-between mb-4 border-b border-[#8A2BE2]/10 pb-3">
                        <h4 className="font-bold text-lg">{editingQuestion ? 'Edit Question' : 'Create New Question'}</h4>
                        <button
                          onClick={() => setQuestionFormOpen(false)}
                          className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <form onSubmit={saveQuestion} className="flex flex-col gap-5">
                        
                        {/* Meta Settings */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs uppercase font-semibold text-zinc-400 font-mono">Category</label>
                            <select
                              value={qCategoryId}
                              onChange={(e) => setQCategoryId(e.target.value)}
                              required
                              className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                            >
                              <option value="" disabled>Select category...</option>
                              {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name.en} ({c.name.hu})</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs uppercase font-semibold text-zinc-400 font-mono">Difficulty Level</label>
                            <select
                              value={qDifficulty}
                              onChange={(e) => handleDifficultyChange(e.target.value as any)}
                              className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                            >
                              <option value="easy">Easy (10 points)</option>
                              <option value="medium">Medium (20 points)</option>
                              <option value="hard">Hard (30 points)</option>
                            </select>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs uppercase font-semibold text-zinc-400 font-mono">Custom Points Weight</label>
                            <input
                              type="number"
                              value={qPoints}
                              onChange={(e) => setQPoints(Number(e.target.value))}
                              required
                              min={1}
                              max={100}
                              className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                            />
                          </div>
                        </div>

                        {/* Localized Question Text */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs uppercase font-semibold text-[#FFB000] font-mono">Question Text (Hungarian / HU)</label>
                            <textarea
                              rows={2}
                              value={qTextHu}
                              onChange={(e) => setQTextHu(e.target.value)}
                              required
                              placeholder="pl. Melyik filmben játszotta Keanu Reeves Neót?"
                              className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                            />
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs uppercase font-semibold text-[#8A2BE2] font-mono">Question Text (English / EN)</label>
                            <textarea
                              rows={2}
                              value={qTextEn}
                              onChange={(e) => setQTextEn(e.target.value)}
                              required
                              placeholder="e.g. In which movie did Keanu Reeves play Neo?"
                              className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                            />
                          </div>
                        </div>

                        {/* Localized Options */}
                        <div className="border-t border-[#8A2BE2]/10 pt-4">
                          <h5 className="font-bold text-sm mb-3">Answers & Options Grid</h5>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            
                            {/* Hungarian options */}
                            <div className="flex flex-col gap-3">
                              <span className="text-xs font-semibold text-zinc-400 font-mono">HU Options (A, B, C, D)</span>
                              {qOptionsHu.map((opt, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-zinc-500 w-4">{String.fromCharCode(65 + idx)}</span>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => {
                                      const updated = [...qOptionsHu];
                                      updated[idx] = e.target.value;
                                      setQOptionsHu(updated);
                                    }}
                                    required
                                    placeholder={`Magyar opció ${String.fromCharCode(65 + idx)}`}
                                    className="flex-1 px-4 py-2 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                                  />
                                </div>
                              ))}
                            </div>

                            {/* English options */}
                            <div className="flex flex-col gap-3">
                              <span className="text-xs font-semibold text-zinc-400 font-mono">EN Options (A, B, C, D)</span>
                              {qOptionsEn.map((opt, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-zinc-500 w-4">{String.fromCharCode(65 + idx)}</span>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => {
                                      const updated = [...qOptionsEn];
                                      updated[idx] = e.target.value;
                                      setQOptionsEn(updated);
                                    }}
                                    required
                                    placeholder={`English option ${String.fromCharCode(65 + idx)}`}
                                    className="flex-1 px-4 py-2 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
                                  />
                                </div>
                              ))}
                            </div>

                          </div>
                        </div>

                        {/* Correct Option Select */}
                        <div className="flex flex-col gap-1.5 max-w-xs">
                          <label className="text-xs uppercase font-semibold text-[#00A86B] font-mono">Correct Option Choice</label>
                          <select
                            value={qCorrectIndex}
                            onChange={(e) => setQCorrectIndex(Number(e.target.value))}
                            className="px-4 py-2.5 bg-[#1A102F]/80 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors font-bold text-[#00A86B]"
                          >
                            <option value={0}>A (Option 1)</option>
                            <option value={1}>B (Option 2)</option>
                            <option value={2}>C (Option 3)</option>
                            <option value={3}>D (Option 4)</option>
                          </select>
                        </div>

                        <div className="flex justify-end gap-3 border-t border-[#8A2BE2]/10 pt-4">
                          <button
                            type="button"
                            onClick={() => setQuestionFormOpen(false)}
                            className="px-4 py-2 rounded-xl bg-zinc-800 text-sm font-semibold hover:bg-zinc-700 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-[#00A86B] hover:bg-[#00c07a] text-sm font-bold transition-colors cursor-pointer"
                          >
                            Save Question
                          </button>
                        </div>

                      </form>
                    </div>
                  )}

                  <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl overflow-hidden backdrop-blur-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#1A102F]/80 text-zinc-400 uppercase tracking-wider text-xs border-b border-[#8A2BE2]/10 font-mono">
                          <tr>
                            <th className="px-6 py-4">Question Text (EN / HU)</th>
                            <th className="px-6 py-4">Category</th>
                            <th className="px-6 py-4">Difficulty</th>
                            <th className="px-6 py-4">Points</th>
                            <th className="px-6 py-4">Correct</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#8A2BE2]/10 text-zinc-300">
                          {questions.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="text-center py-8 text-zinc-500 font-mono">
                                No questions found in the database. Please add/seed questions.
                              </td>
                            </tr>
                          ) : (
                            questions.map((q) => {
                              const cat = categories.find(c => c.id === q.category_id);
                              return (
                                <tr key={q.id} className="hover:bg-[#8A2BE2]/5 transition-colors">
                                  <td className="px-6 py-4 max-w-sm">
                                    <div className="font-semibold text-white line-clamp-1">{q.question_text.en}</div>
                                    <div className="text-xs text-zinc-400 italic line-clamp-1 mt-0.5">{q.question_text.hu}</div>
                                  </td>
                                  <td className="px-6 py-4 font-semibold">
                                    {cat ? cat.name.en : <span className="text-zinc-600 font-mono">Uncategorized</span>}
                                  </td>
                                  <td className="px-6 py-4">
                                    {q.difficulty === 'easy' && (
                                      <span className="px-2 py-0.5 rounded bg-[#00A86B]/10 text-[#00A86B] border border-[#00A86B]/20 text-xs font-bold font-mono">EASY</span>
                                    )}
                                    {q.difficulty === 'medium' && (
                                      <span className="px-2 py-0.5 rounded bg-[#FFB000]/10 text-[#FFB000] border border-[#FFB000]/20 text-xs font-bold font-mono">MEDIUM</span>
                                    )}
                                    {q.difficulty === 'hard' && (
                                      <span className="px-2 py-0.5 rounded bg-[#FF3B30]/10 text-[#FF3B30] border border-[#FF3B30]/20 text-xs font-bold font-mono">HARD</span>
                                    )}
                                  </td>
                                  <td className="px-6 py-4 font-mono font-bold text-white">{q.points}</td>
                                  <td className="px-6 py-4 font-mono font-bold text-[#00A86B]">
                                    {String.fromCharCode(65 + q.correct_option_index)}
                                  </td>
                                  <td className="px-6 py-4 text-right flex justify-end gap-1">
                                    <button
                                      onClick={() => handleOpenEditQuestion(q)}
                                      className="p-2 hover:bg-[#8A2BE2]/10 text-zinc-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                                      title="Edit Question"
                                    >
                                      <Edit2 className="w-4.5 h-4.5" />
                                    </button>
                                    <button
                                      onClick={() => deleteQuestion(q.id)}
                                      className="p-2 hover:bg-[#FF3B30]/10 text-zinc-400 hover:text-[#FF3B30] rounded-lg transition-colors cursor-pointer"
                                      title="Delete Question"
                                    >
                                      <Trash2 className="w-4.5 h-4.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* CANVA BULK EXPORT TAB */}
              {activeTab === 'export' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h2 className="text-3xl font-extrabold tracking-tight">Canva Bulk CSV Export</h2>
                    <p className="text-zinc-400 text-sm mt-1">Export your question database formatted perfectly for Canva Bulk Create templates to design TikTok/Shorts slides.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* Settings card */}
                    <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-8 backdrop-blur-sm flex flex-col gap-6">
                      <h4 className="font-bold text-lg border-b border-[#8A2BE2]/10 pb-3">Export Configuration</h4>

                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold">Select Output Language</label>
                        <div className="grid grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => setExportLang('hu')}
                            className={`p-4 rounded-xl border font-bold text-sm transition-all cursor-pointer ${
                              exportLang === 'hu'
                                ? 'bg-[#8A2BE2]/20 border-[#8A2BE2] text-white shadow-[0_0_15px_rgba(138,43,226,0.15)]'
                                : 'bg-[#1A102F]/40 border-zinc-700/50 text-zinc-400 hover:text-white'
                            }`}
                          >
                            Hungarian (Default)
                          </button>
                          <button
                            type="button"
                            onClick={() => setExportLang('en')}
                            className={`p-4 rounded-xl border font-bold text-sm transition-all cursor-pointer ${
                              exportLang === 'en'
                                ? 'bg-[#8A2BE2]/20 border-[#8A2BE2] text-white shadow-[0_0_15px_rgba(138,43,226,0.15)]'
                                : 'bg-[#1A102F]/40 border-zinc-700/50 text-zinc-400 hover:text-white'
                            }`}
                          >
                            English (Secondary)
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold">Export Statistics</span>
                        <div className="bg-[#1A102F]/60 rounded-xl p-4 text-xs font-mono text-zinc-300 flex flex-col gap-2">
                          <div className="flex justify-between">
                            <span>Total Rows:</span>
                            <span className="text-white font-bold">{questions.length} questions</span>
                          </div>
                          <div className="flex justify-between">
                            <span>CSV Delimiter:</span>
                            <span className="text-white font-bold">Comma (,)</span>
                          </div>
                          <div className="flex justify-between">
                            <span>File Encoding:</span>
                            <span className="text-white font-bold">UTF-8 with BOM (Excel/Canva Safe)</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={triggerCsvExport}
                        disabled={exporting || questions.length === 0}
                        className="w-full py-4 bg-[#00A86B] hover:bg-[#00c07a] disabled:bg-zinc-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(0,168,107,0.2)] cursor-pointer mt-4"
                      >
                        {exporting ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>Generating CSV file...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-5 h-5" />
                            <span>Download CSV Export</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Canva Instructions */}
                    <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-8 flex flex-col gap-4">
                      <h4 className="font-bold text-lg text-[#FFB000]">TikTok bulk creation in Canva</h4>
                      
                      <div className="flex flex-col gap-4 text-sm text-zinc-300 leading-relaxed">
                        <p>Follow these quick steps to generate dozens of TikTok quiz videos in minutes:</p>
                        
                        <ol className="list-decimal pl-5 flex flex-col gap-3 font-medium">
                          <li>
                            Download the CSV file using the <strong className="text-white">Export Configuration</strong> card.
                          </li>
                          <li>
                            Open <strong className="text-white">Canva</strong> and choose a <strong className="text-white">TikTok Video (1080x1920)</strong> template.
                          </li>
                          <li>
                            Design your slide structure: place Text elements for <code className="text-[#FFB000]">Question</code>, options <code className="text-[#FFB000]">A, B, C, D</code>, and <code className="text-[#FFB000]">Category</code>.
                          </li>
                          <li>
                            On Canva's left sidebar, click <strong className="text-white">Apps</strong> and search for <strong className="text-white">Bulk Create</strong>.
                          </li>
                          <li>
                            Select <strong className="text-white">Upload CSV</strong> and pick your downloaded file.
                          </li>
                          <li>
                            Right-click each element on your Canva design, click <strong className="text-white">Connect data</strong>, and map it to the corresponding CSV column name (e.g. mapping the question text box to the <em>Question</em> column).
                          </li>
                          <li>
                            Click <strong className="text-white">Continue</strong> and <strong className="text-white">Generate pages</strong> to automatically create all quiz videos.
                          </li>
                        </ol>

                        <div className="mt-2 bg-[#8A2BE2]/5 border border-[#8A2BE2]/20 rounded-xl p-4 flex gap-3 text-xs">
                          <Shield className="w-5 h-5 text-[#8A2BE2] shrink-0" />
                          <p className="text-zinc-400">
                            <strong>Encoding Notice:</strong> Hungarian accents like <em>ő, ű, á, é, í, ó, ö, ú, ü</em> are saved using UTF-8 BOM encoding. Excel, Numbers, and Canva will automatically parse them correctly.
                          </p>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}
            </>
          )}

        </main>
      </div>

    </div>
  );
}
