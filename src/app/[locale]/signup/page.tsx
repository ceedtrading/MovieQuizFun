'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { createClient } from '@/utils/supabase/client';
import { UserPlus, User, Mail, Key, AlertTriangle, CheckCircle } from 'lucide-react';

export default function SignupPage() {
  const t = useTranslations('Auth');
  const router = useRouter();
  const supabase = createClient();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username
          }
        }
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      setSuccessMsg(t('successSignup'));
      setLoading(false);
      
      // Auto-redirect to login page after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 2000);

    } catch (err) {
      setErrorMsg(t('errorMsg'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2D1B4E] via-[#1A102F] to-[#0F0A1C] text-white flex flex-col items-center justify-center p-6 relative select-none">
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-[#8A2BE2]/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Form Container */}
      <div className="w-full max-w-md bg-[#2D1B4E]/40 border border-[#8A2BE2]/20 rounded-3xl p-8 backdrop-blur-md shadow-[0_0_50px_rgba(138,43,226,0.15)] z-10">
        
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/">
            <h1 className="text-3xl font-extrabold tracking-tight mb-2">
              Movie<span className="text-[#FFB000]">Quiz</span>
            </h1>
          </Link>
          <p className="text-zinc-400 text-sm">{t('signup')}</p>
        </div>

        {/* Error alert */}
        {errorMsg && (
          <div className="bg-[#FF3B30]/10 border border-[#FF3B30]/30 rounded-xl p-4 flex items-start gap-3 mb-6 text-sm text-[#FF3B30]">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p>{errorMsg}</p>
          </div>
        )}

        {/* Success alert */}
        {successMsg && (
          <div className="bg-[#00A86B]/10 border border-[#00A86B]/30 rounded-xl p-4 flex items-start gap-3 mb-6 text-sm text-[#00A86B]">
            <CheckCircle className="w-5 h-5 shrink-0 animate-pulse" />
            <p>{successMsg}</p>
          </div>
        )}

        <form onSubmit={handleSignup} className="flex flex-col gap-5">
          {/* Username input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-mono text-zinc-400 uppercase tracking-wider">{t('username')}</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="moviefan99"
                className="w-full pl-12 pr-4 py-3.5 bg-[#1A102F]/60 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
              />
            </div>
          </div>

          {/* Email input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-mono text-zinc-400 uppercase tracking-wider">{t('email')}</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full pl-12 pr-4 py-3.5 bg-[#1A102F]/60 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
              />
            </div>
          </div>

          {/* Password input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-mono text-zinc-400 uppercase tracking-wider">{t('password')}</label>
            <div className="relative">
              <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full pl-12 pr-4 py-3.5 bg-[#1A102F]/60 border border-[#8A2BE2]/20 rounded-xl text-white text-sm focus:outline-none focus:border-[#8A2BE2] transition-colors"
              />
            </div>
          </div>

          {/* Submit */}
          <button 
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-[#00A86B] hover:bg-[#00c07a] disabled:bg-zinc-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(0,168,107,0.2)] cursor-pointer mt-2"
          >
            <UserPlus className="w-5 h-5" />
            <span>{loading ? '...' : t('submitSignup')}</span>
          </button>
        </form>

        <div className="text-center mt-6 text-sm">
          <Link href="/login" className="text-[#FFB000] hover:text-[#ffd666] transition-colors">
            {t('alreadyHaveAccount')}
          </Link>
        </div>

      </div>
    </div>
  );
}
