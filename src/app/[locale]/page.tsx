import { getTranslations } from 'next-intl/server';
import { Target, Trophy, Zap, Bell, BarChart3, Clapperboard } from 'lucide-react';
import { Link } from '@/i18n/routing';
import LandingAuthBlock from '@/components/LandingAuthBlock';

export default async function LandingPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations('Landing');

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2D1B4E] via-[#1A102F] to-[#0F0A1C] text-white flex flex-col items-center justify-between p-6 md:p-12 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-[#8A2BE2]/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-[#FFB000]/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Main Container */}
      <main className="w-full max-w-4xl flex-col items-center text-center my-auto z-10 flex-1 flex justify-center py-8">
        
        {/* Movie Logo Icon */}
        <div className="flex justify-center mb-6 select-none">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#FFB000] to-amber-500 flex items-center justify-center text-[#1A102F] shadow-[0_0_30px_rgba(255,176,0,0.3)] hover:scale-110 hover:rotate-6 transition-all duration-300 cursor-pointer">
            <Clapperboard className="w-10 h-10" />
          </div>
        </div>

        {/* Header Title */}
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-4 select-none font-sans">

          Movie<span className="text-[#FFB000]">Quiz</span>
        </h1>
        <p className="text-base md:text-lg text-zinc-300 max-w-2xl mx-auto mb-12">
          {t('subtitle')}
        </p>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-12">
          {/* Card 1: Categories */}
          <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-6 backdrop-blur-md flex flex-col items-center text-center hover:border-[#8A2BE2]/40 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#8A2BE2]/10 flex items-center justify-center mb-4 text-[#8A2BE2]">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-2">{t('features.categories.title')}</h3>
            <p className="text-sm text-zinc-400">{t('features.categories.description')}</p>
          </div>

          {/* Card 2: Scoring */}
          <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-6 backdrop-blur-md flex flex-col items-center text-center hover:border-[#8A2BE2]/40 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#FFB000]/10 flex items-center justify-center mb-4 text-[#FFB000]">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-2">{t('features.scoring.title')}</h3>
            <p className="text-sm text-zinc-400">{t('features.scoring.description')}</p>
          </div>

          {/* Card 3: Interactive */}
          <div className="bg-[#2D1B4E]/30 border border-[#8A2BE2]/20 rounded-2xl p-6 backdrop-blur-md flex flex-col items-center text-center hover:border-[#8A2BE2]/40 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#00A86B]/10 flex items-center justify-center mb-4 text-[#00A86B]">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-2">{t('features.interactive.title')}</h3>
            <p className="text-sm text-zinc-400">{t('features.interactive.description')}</p>
          </div>
        </div>

        {/* Dynamic Auth Block */}
        <LandingAuthBlock />

        {/* Bulleted details */}
        <div className="flex flex-wrap items-center justify-center gap-y-2 gap-x-4 text-xs text-zinc-400 mt-6 select-none">
          <span className="flex items-center gap-1">
            <Bell className="w-3.5 h-3.5 text-[#FFB000]" />
            {t('competition.bullet1')}
          </span>
          <span className="hidden sm:inline text-zinc-600">•</span>
          <span className="flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-[#FFB000]" />
            {t('competition.bullet2')}
          </span>
          <span className="hidden sm:inline text-zinc-600">•</span>
          <span className="flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5 text-[#FFB000]" />
            {t('competition.bullet3')}
          </span>
        </div>

      </main>

      {/* Footer / Locale Switcher */}
      <footer className="w-full max-w-4xl flex items-center justify-between text-xs text-zinc-500 z-10 border-t border-[#8A2BE2]/10 pt-6">
        <p>© 2026 MovieQuizFun · www.moviequiz.fun</p>
        <div className="flex gap-4">
          <Link href="/" locale="hu" className={`hover:text-white transition-colors ${locale === 'hu' ? 'text-white font-bold' : ''}`}>Magyar</Link>
          <Link href="/" locale="en" className={`hover:text-white transition-colors ${locale === 'en' ? 'text-white font-bold' : ''}`}>English</Link>
        </div>
      </footer>
    </div>
  );
}
