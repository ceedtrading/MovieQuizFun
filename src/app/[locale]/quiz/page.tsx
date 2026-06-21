'use client';

import React, { useState, useEffect } from 'react';
import { ArrowLeft, Clock, Star, RefreshCw, Trophy, Home, Loader2, Save } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { AdPlaceholder } from '@/components/AdPlaceholder';
import { createClient } from '@/utils/supabase/client';

interface Question {
  id: string;
  category_id: string;
  question_text: { hu: string; en: string };
  options: { hu: string[]; en: string[] };
  correct_option_index: number;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
}

const fallbackQuestions: Question[] = [
  {
    id: '1',
    category_id: '',
    question_text: {
      hu: "Melyik filmben játszotta Keanu Reeves Neót?",
      en: "In which movie did Keanu Reeves play Neo?"
    },
    options: {
      hu: ["John Wick", "Féktelenül", "Mátrix", "Holtpont"],
      en: ["John Wick", "Speed", "The Matrix", "Point Break"]
    },
    correct_option_index: 2,
    difficulty: 'easy',
    points: 10
  },
  {
    id: '2',
    category_id: '',
    question_text: {
      hu: "Melyik rendező készítette a 'Csillagok között' (Interstellar) című filmet?",
      en: "Which director made the movie 'Interstellar'?"
    },
    options: {
      hu: ["Steven Spielberg", "Christopher Nolan", "Quentin Tarantino", "Ridley Scott"],
      en: ["Steven Spielberg", "Christopher Nolan", "Quentin Tarantino", "Ridley Scott"]
    },
    correct_option_index: 1,
    difficulty: 'medium',
    points: 20
  },
  {
    id: '3',
    category_id: '',
    question_text: {
      hu: "Melyik film nyerte a legjobb filmnek járó Oscart 2020-ban?",
      en: "Which movie won the Oscar for Best Picture in 2020?"
    },
    options: {
      hu: ["1917", "Joker", "Élősködők (Parasite)", "Volt egyszer egy... Hollywood"],
      en: ["1917", "Joker", "Parasite", "Once Upon a Time in Hollywood"]
    },
    correct_option_index: 2,
    difficulty: 'hard',
    points: 30
  }
];

export default function QuizPage() {
  const t = useTranslations('Quiz');
  const locale = useLocale() as 'hu' | 'en';
  const router = useRouter();
  const supabase = createClient();

  // DB States
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [savingScore, setSavingScore] = useState(false);

  // Game States
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes timer
  const [isQuizComplete, setIsQuizComplete] = useState(false);

  useEffect(() => {
    fetchQuestionsAndUser();
  }, []);

  const fetchQuestionsAndUser = async () => {
    try {
      // 1. Fetch user session
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setCurrentUser(session.user);
      }

      // 2. Fetch questions from DB
      const { data, error } = await supabase
        .from('mq_questions')
        .select('*');

      if (!error && data && data.length > 0) {
        // Shuffle questions or take first 5
        setQuestions(data.slice(0, 5));
      } else {
        // Fallback to local questions
        setQuestions(fallbackQuestions);
      }
    } catch (err) {
      setQuestions(fallbackQuestions);
    } finally {
      setLoading(false);
    }
  };

  // Timer Effect
  useEffect(() => {
    if (timeLeft <= 0 || isQuizComplete || loading) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, isQuizComplete, loading]);

  // Handle Timeout
  useEffect(() => {
    if (timeLeft === 0 && !loading) {
      handleQuizFinished();
    }
  }, [timeLeft, loading]);

  const currentQuestion = questions[currentIdx];
  const progressPercentAfter = questions.length > 0 ? Math.round(((currentIdx + 1) / questions.length) * 100) : 0;

  // Format Timer output
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleAnswerSelect = (optionIdx: number) => {
    if (isAnswered) return;
    setSelectedAns(optionIdx);
    setIsAnswered(true);

    const correct = optionIdx === currentQuestion.correct_option_index;
    if (correct) {
      setScore((prev) => prev + currentQuestion.points);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedAns(null);
      setIsAnswered(false);
    } else {
      handleQuizFinished();
    }
  };

  const handleQuizFinished = async () => {
    setIsQuizComplete(true);
    
    // Save score if logged in
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      setSavingScore(true);
      try {
        const { data: profile } = await supabase
          .from('mq_profiles')
          .select('total_score, quizzes_played')
          .eq('id', session.user.id)
          .single();

        await supabase
          .from('mq_profiles')
          .update({
            total_score: (profile?.total_score || 0) + score,
            quizzes_played: (profile?.quizzes_played || 0) + 1
          })
          .eq('id', session.user.id);
        
        setScoreSaved(true);
      } catch (e) {
        console.error('Error saving quiz score:', e);
      } finally {
        setSavingScore(false);
      }
    }
  };

  const resetQuiz = () => {
    setCurrentIdx(0);
    setSelectedAns(null);
    setIsAnswered(false);
    setScore(0);
    setTimeLeft(300);
    setIsQuizComplete(false);
    setScoreSaved(false);
  };

  const letterBadges = ['A', 'B', 'C', 'D'];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1A102F] text-white flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#FFB000] animate-spin mb-4" />
        <p className="text-zinc-400 font-mono tracking-widest text-sm uppercase">Loading quiz questions...</p>
      </div>
    );
  }

  if (isQuizComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#2D1B4E] via-[#1A102F] to-[#0F0A1C] text-white flex flex-col items-center justify-center p-6 relative">
        <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-[#8A2BE2]/10 rounded-full blur-[120px] pointer-events-none"></div>
        
        {/* Results Card */}
        <div className="w-full max-w-lg bg-[#2D1B4E]/40 border border-[#8A2BE2]/20 rounded-3xl p-8 backdrop-blur-md text-center shadow-[0_0_50px_rgba(138,43,226,0.2)]">
          <Trophy className="w-16 h-16 text-[#FFB000] mx-auto mb-4 animate-bounce" />
          <h2 className="text-3xl font-extrabold tracking-tight mb-2">
            {locale === 'hu' ? 'Kvíz Befejezve!' : 'Quiz Completed!'}
          </h2>
          <p className="text-zinc-400 text-sm mb-6">
            {locale === 'hu' ? 'Nagyszerű munka! Itt vannak a pontjaid:' : 'Great job! Here are your results:'}
          </p>

          <div className="bg-[#1A102F]/60 border border-[#8A2BE2]/10 rounded-2xl p-6 mb-4 flex items-center justify-around">
            <div>
              <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-1">
                {locale === 'hu' ? 'Összes pont' : 'Total Score'}
              </p>
              <p className="text-4xl font-extrabold text-[#FFB000]">{score}</p>
            </div>
            <div className="w-px h-12 bg-zinc-800"></div>
            <div>
              <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-1">
                {locale === 'hu' ? 'Kérdések' : 'Questions'}
              </p>
              <p className="text-4xl font-extrabold text-white font-mono">
                {questions.length}
              </p>
            </div>
          </div>

          {/* Scoring status banner */}
          <div className="mb-6">
            {currentUser ? (
              scoreSaved ? (
                <div className="inline-flex items-center gap-2 text-xs font-mono text-[#00A86B] bg-[#00A86B]/15 border border-[#00A86B]/30 px-4.5 py-2 rounded-xl">
                  <Save className="w-3.5 h-3.5" />
                  <span>{locale === 'hu' ? 'Pontszám sikeresen elmentve a profilodhoz!' : 'Score successfully saved to your profile!'}</span>
                </div>
              ) : (
                savingScore ? (
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 bg-zinc-800/50 border border-zinc-700 px-4.5 py-2 rounded-xl">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{locale === 'hu' ? 'Pontszám mentése...' : 'Saving score to profile...'}</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-[#FF3B30] bg-[#FF3B30]/10 border border-[#FF3B30]/20 px-4.5 py-2 rounded-xl">
                    <span>{locale === 'hu' ? 'Nem sikerült elmenteni a pontszámot.' : 'Failed to save score.'}</span>
                  </div>
                )
              )
            ) : (
              <div className="text-xs text-zinc-400 bg-zinc-800/30 border border-zinc-700/50 px-4.5 py-2.5 rounded-xl leading-relaxed">
                📢 {locale === 'hu' ? (
                  <>A pontjaid nincsenek elmentve mert vendégként játszol. <Link href="/signup" className="text-[#FFB000] font-bold hover:underline">Regisztrálj</Link> a versenybe szálláshoz!</>
                ) : (
                  <>Your scores are not saved because you are playing as guest. <Link href="/signup" className="text-[#FFB000] font-bold hover:underline">Sign up</Link> to save your progress!</>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button 
              onClick={resetQuiz}
              className="flex-1 py-3.5 bg-[#8A2BE2]/40 hover:bg-[#8A2BE2]/60 text-white font-bold rounded-xl border border-[#8A2BE2]/40 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{locale === 'hu' ? 'Újra' : 'Try Again'}</span>
            </button>
            <Link 
              href="/"
              className="flex-1 py-3.5 bg-[#00A86B] hover:bg-[#00c07a] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(0,168,107,0.2)] cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{locale === 'hu' ? 'Kezdőlap' : 'Home'}</span>
            </Link>
          </div>
        </div>

        {/* Ad block at completion page */}
        <AdPlaceholder type="leaderboard" className="mt-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2D1B4E] via-[#1A102F] to-[#0F0A1C] text-white flex flex-col items-center p-6 relative overflow-hidden select-none">
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-[#8A2BE2]/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Main Container */}
      <div className="w-full max-w-2xl flex-1 flex flex-col justify-between z-10 pt-4 pb-8">
        
        {/* Navigation / Header */}
        <header className="flex items-center justify-between mb-8">
          <Link 
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('back')}</span>
          </Link>
          <div className="flex items-center gap-6">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold bg-[#2D1B4E]/50 border border-[#8A2BE2]/30 px-3 py-1 rounded-full text-zinc-200">
              <Clock className="w-4 h-4 text-[#FFB000]" />
              <span className="font-mono">{formatTime(timeLeft)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold bg-[#2D1B4E]/50 border border-[#8A2BE2]/30 px-3 py-1 rounded-full text-[#FFB000]">
              <Star className="w-4 h-4 fill-current text-[#FFB000]" />
              <span className="font-mono">{score}</span>
            </span>
          </div>
        </header>

        {/* Progress Bar Area */}
        <div className="w-full mb-6">
          <div className="flex justify-between items-center text-xs text-zinc-400 mb-2 font-mono">
            <span>{t('questionOf', { current: currentIdx + 1, total: questions.length })}</span>
            <span>{progressPercentAfter}% {t('complete')}</span>
          </div>
          <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#FFB000] to-amber-500 rounded-full transition-all duration-300"
              style={{ width: `${progressPercentAfter}%` }}
            ></div>
          </div>
        </div>

        {/* Question Panel */}
        <div className="bg-[#2D1B4E]/40 border border-[#8A2BE2]/20 rounded-3xl p-8 backdrop-blur-md flex-1 flex flex-col justify-between shadow-[0_0_40px_rgba(138,43,226,0.15)] mb-6">
          
          {/* Difficulty / Points Badge */}
          <div className="flex justify-center mb-6">
            <span className="inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-bold font-mono tracking-widest uppercase bg-[#8A2BE2]/20 border border-[#8A2BE2]/30 text-zinc-300">
              {currentQuestion.difficulty === 'easy' ? t('easy') : currentQuestion.difficulty === 'medium' ? t('medium') : t('hard')}
              <span className="mx-2 text-[#8A2BE2]">•</span>
              {t('points', { count: currentQuestion.points })}
            </span>
          </div>

          {/* Question Text */}
          <h2 className="text-xl md:text-2xl font-bold text-center text-white leading-snug mb-8">
            {currentQuestion.question_text[locale] || currentQuestion.question_text.en}
          </h2>

          {/* Options Grid */}
          <div className="grid grid-cols-1 gap-4 w-full">
            {(currentQuestion.options[locale] || currentQuestion.options.en).map((option, idx) => {
              const isSelected = selectedAns === idx;
              const isCorrect = idx === currentQuestion.correct_option_index;
              
              let btnClass = "bg-white text-[#1A102F] hover:bg-zinc-100 hover:scale-[1.01] border-transparent";
              let badgeClass = "bg-[#1A102F]/5 text-[#1A102F]";

              if (isAnswered) {
                if (isCorrect) {
                  btnClass = "bg-[#00A86B] text-white border-[#00A86B] shadow-[0_0_15px_rgba(0,168,107,0.3)]";
                  badgeClass = "bg-white/20 text-white";
                } else if (isSelected) {
                  btnClass = "bg-[#FF3B30] text-white border-[#FF3B30] shadow-[0_0_15px_rgba(255,59,48,0.3)]";
                  badgeClass = "bg-white/20 text-white";
                } else {
                  btnClass = "bg-white/10 text-zinc-400 border-[#8A2BE2]/10 opacity-60";
                  badgeClass = "bg-white/10 text-zinc-400";
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleAnswerSelect(idx)}
                  disabled={isAnswered}
                  className={`w-full text-left rounded-2xl p-5 border-2 flex items-center gap-4 font-semibold transition-all duration-200 cursor-pointer ${btnClass}`}
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${badgeClass}`}>
                    {letterBadges[idx]}
                  </span>
                  <span className="flex-1 text-sm md:text-base leading-snug">{option}</span>
                </button>
              );
            })}
          </div>

          {/* Next Button Action Area */}
          <div className="mt-8 flex justify-end h-12">
            {isAnswered && (
              <button
                onClick={handleNext}
                className="px-8 py-3 bg-[#FFB000] hover:bg-[#ffd666] text-black font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(255,176,0,0.3)] flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {currentIdx + 1 === questions.length ? t('finish') : t('next')}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Ad unit */}
        <AdPlaceholder type="leaderboard" />
      </div>
    </div>
  );
}

