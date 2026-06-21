'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { createClient } from '@/utils/supabase/client';
import { Trophy, UserPlus, LogIn, LogOut, ArrowRight, Shield, Loader2 } from 'lucide-react';

export default function LandingAuthBlock() {
  const t = useTranslations('Landing');
  const locale = useLocale();
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [tablesMissing, setTablesMissing] = useState(false);

  useEffect(() => {
    fetchSession();
    
    // Subscribe to auth state updates
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user);
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        await fetchProfile(session.user.id);
      } else {
        // Also check table existence even if logged out, to show developer alert if tables are missing
        const { error } = await supabase.from('mq_profiles').select('id').limit(1);
        if (error && (error.code === 'PGRST205' || error.message?.includes('schema cache'))) {
          setTablesMissing(true);
        }
        setLoading(false);
      }
    } catch (err) {
      setLoading(false);
    }
  };

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('mq_profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) {
        if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
          setTablesMissing(true);
        }
        // If profile query fails but user exists, they might not have profile yet or table is missing
        setLoading(false);
        return;
      }
      if (data) {
        setProfile(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setTablesMissing(false);
    setLoading(false);
    router.refresh();
  };

  if (loading) {
    return (
      <div className="w-full bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-8 backdrop-blur-lg flex flex-col items-center justify-center min-h-[220px]">
        <Loader2 className="w-8 h-8 text-[#FFB000] animate-spin" />
        <span className="text-zinc-400 text-xs font-mono mt-3 uppercase tracking-wider">Loading user profile...</span>
      </div>
    );
  }

  if (user) {
    return (
      <div className="w-full bg-gradient-to-r from-[#2D1B4E]/40 via-[#8A2BE2]/10 to-[#2D1B4E]/40 border border-[#FFB000]/25 rounded-2xl p-8 backdrop-blur-lg flex flex-col items-center shadow-[0_0_40px_rgba(138,43,226,0.15)] relative overflow-hidden">
        
        {/* Tables Missing Warning */}
        {tablesMissing && (
          <div className="w-full bg-[#FF3B30]/15 border border-[#FF3B30]/35 text-[#FF3B30] p-4 rounded-xl mb-6 text-xs text-left leading-relaxed">
            <p className="font-bold text-sm mb-1">⚠️ Database Schema Missing</p>
            <p className="mb-2">
              The MovieQuiz tables (<code className="bg-[#FF3B30]/10 px-1 rounded">mq_*</code>) were not found in the database. 
              The Admin status check will kick you back to the homepage because the profile table cannot be queried.
            </p>
            <p>
              Please copy the contents of the file <strong className="text-white">supabase/schema_moviequiz.sql</strong> and execute it in your 
              <strong> Supabase Dashboard SQL Editor</strong>. After that, run the seed script to enable admin privileges.
            </p>
          </div>
        )}

        <div className="w-12 h-12 rounded-full bg-[#FFB000]/10 flex items-center justify-center mb-4 text-[#FFB000]">
          <Trophy className="w-6 h-6 animate-pulse" />
        </div>
        
        <h2 className="text-2xl font-bold mb-1">
          {locale === 'hu' ? 'Üdv újra,' : 'Welcome back,'} <span className="text-[#FFB000]">{profile?.username || user.email?.split('@')[0]}</span>!
        </h2>
        
        <p className="text-sm text-zinc-300 font-semibold mb-6">
          {locale === 'hu' ? 'Eddigi pontszámod:' : 'Your total score:'} <span className="text-white font-mono font-extrabold text-base bg-[#8A2BE2]/30 px-3 py-1 rounded-full border border-[#8A2BE2]/40">{profile?.total_score || 0} pts</span>
        </p>

        {/* Action Button Group */}
        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center items-center mb-6">
          <Link
            href="/quiz"
            className="w-full sm:w-auto px-8 py-3.5 bg-[#00A86B] hover:bg-[#00c07a] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(0,168,107,0.3)] cursor-pointer text-sm"
          >
            <span>{locale === 'hu' ? 'Kvíz indítása' : 'Start Quiz'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          
          {profile?.is_admin && (
            <Link
              href="/admin"
              className="w-full sm:w-auto px-8 py-3.5 bg-[#8A2BE2]/40 hover:bg-[#8A2BE2]/60 text-white font-bold rounded-xl border border-[#8A2BE2]/40 flex items-center justify-center gap-2 transition-all cursor-pointer text-sm font-mono"
            >
              <Shield className="w-4.5 h-4.5 text-[#FFB000]" />
              <span>Admin Console</span>
            </Link>
          )}

          <button
            onClick={handleSignOut}
            className="w-full sm:w-auto px-6 py-3.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold rounded-xl border border-zinc-700/50 flex items-center justify-center gap-2 transition-all cursor-pointer text-sm"
          >
            <LogOut className="w-4.5 h-4.5" />
            <span>{locale === 'hu' ? 'Kijelentkezés' : 'Sign Out'}</span>
          </button>
        </div>

        <p className="text-xs text-zinc-500 font-mono">
          {locale === 'hu' ? 'Bejelentkezve mint:' : 'Logged in as:'} {user.email}
        </p>
      </div>
    );
  }

  // Not Logged In View
  return (
    <div className="w-full bg-gradient-to-r from-[#2D1B4E]/40 via-[#8A2BE2]/10 to-[#2D1B4E]/40 border border-[#FFB000]/25 rounded-2xl p-8 backdrop-blur-lg flex flex-col items-center shadow-[0_0_40px_rgba(138,43,226,0.15)] relative overflow-hidden">
      
      {/* Tables Missing Warning for logged out view */}
      {tablesMissing && (
        <div className="w-full bg-[#FF3B30]/15 border border-[#FF3B30]/35 text-[#FF3B30] p-4 rounded-xl mb-6 text-xs text-left leading-relaxed">
          <p className="font-bold text-sm mb-1">⚠️ Database Schema Missing</p>
          <p className="mb-2">
            The MovieQuiz tables (<code className="bg-[#FF3B30]/10 px-1 rounded">mq_*</code>) are missing. 
            Signups and logins will not function fully without them.
          </p>
          <p>
            Please copy the contents of the file <strong className="text-white">supabase/schema_moviequiz.sql</strong> and execute it in your 
            <strong> Supabase Dashboard SQL Editor</strong>.
          </p>
        </div>
      )}
      <div className="w-12 h-12 rounded-full bg-[#FFB000]/10 flex items-center justify-center mb-4 text-[#FFB000]">
        <Trophy className="w-6 h-6 animate-bounce" />
      </div>
      
      <h2 className="text-2xl font-bold mb-3 flex items-center gap-2">
        🏆 {t('competition.title')}
      </h2>
      <p className="text-sm text-zinc-300 max-w-xl mb-6 leading-relaxed">
        {t('competition.description')}
      </p>

      {/* CTA Button Group */}
      <div className="flex flex-col sm:flex-row gap-4 w-full justify-center items-center mb-6">
        <Link
          href="/signup"
          className="w-full sm:w-auto px-8 py-3.5 bg-[#00A86B] hover:bg-[#00c07a] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(0,168,107,0.3)] cursor-pointer text-sm"
        >
          <UserPlus className="w-5 h-5" />
          <span>{t('competition.signUp')}</span>
        </Link>
        <Link
          href="/login"
          className="w-full sm:w-auto px-8 py-3.5 bg-[#8A2BE2]/40 hover:bg-[#8A2BE2]/60 text-white font-bold rounded-xl border border-[#8A2BE2]/40 flex items-center justify-center gap-2 transition-all cursor-pointer text-sm"
        >
          <LogIn className="w-5 h-5" />
          <span>{t('competition.signIn')}</span>
        </Link>
      </div>

      {/* Direct Play (Guest Mode) Callout */}
      <div className="mb-6">
        <Link 
          href="/quiz"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#FFB000] hover:text-[#ffd666] transition-colors group cursor-pointer"
        >
          <span>{locale === 'hu' ? 'Kvíz indítása vendégként' : 'Start Quiz as Guest'}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
