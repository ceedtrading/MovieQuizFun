-- 1. Create categories table
CREATE TABLE IF NOT EXISTS public.mq_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name JSONB NOT NULL,
  parent_category_id UUID REFERENCES public.mq_categories(id) ON DELETE SET NULL
);

-- 2. Create questions table
CREATE TABLE IF NOT EXISTS public.mq_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.mq_categories(id) ON DELETE CASCADE,
  question_text JSONB NOT NULL,
  options JSONB NOT NULL,
  correct_option_index INTEGER NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  points INTEGER NOT NULL
);

-- 3. Create profiles table
CREATE TABLE IF NOT EXISTS public.mq_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  total_score INTEGER DEFAULT 0,
  quizzes_played INTEGER DEFAULT 0,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on all tables
ALTER TABLE public.mq_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mq_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mq_profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow public read on categories" ON public.mq_categories;
DROP POLICY IF EXISTS "Allow admin CRUD on categories" ON public.mq_categories;
DROP POLICY IF EXISTS "Allow public read on questions" ON public.mq_questions;
DROP POLICY IF EXISTS "Allow admin CRUD on questions" ON public.mq_questions;
DROP POLICY IF EXISTS "Allow select profiles" ON public.mq_profiles;
DROP POLICY IF EXISTS "Allow update own profile" ON public.mq_profiles;
DROP POLICY IF EXISTS "Allow admin CRUD on RLS profiles" ON public.mq_profiles;

-- Create public read policies
CREATE POLICY "Allow public read on categories" ON public.mq_categories
  FOR SELECT USING (true);

CREATE POLICY "Allow public read on questions" ON public.mq_questions
  FOR SELECT USING (true);

CREATE POLICY "Allow select profiles" ON public.mq_profiles
  FOR SELECT USING (true);

-- Create update policy for own profile
CREATE POLICY "Allow update own profile" ON public.mq_profiles
  FOR UPDATE USING (auth.uid() = id);

-- Create admin check function
CREATE OR REPLACE FUNCTION public.is_mq_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN COALESCE(
    (SELECT is_admin FROM public.mq_profiles WHERE id = auth.uid()),
    false
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create admin policies
CREATE POLICY "Allow admin CRUD on categories" ON public.mq_categories
  FOR ALL USING (public.is_mq_admin());

CREATE POLICY "Allow admin CRUD on questions" ON public.mq_questions
  FOR ALL USING (public.is_mq_admin());

CREATE POLICY "Allow admin CRUD on RLS profiles" ON public.mq_profiles
  FOR ALL USING (public.is_mq_admin());

-- Create auto-profile trigger for new signups
CREATE OR REPLACE FUNCTION public.handle_new_mq_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.mq_profiles (id, username, total_score, quizzes_played, is_admin)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    0,
    0,
    FALSE
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind trigger
DROP TRIGGER IF EXISTS on_mq_user_created ON auth.users;
CREATE TRIGGER on_mq_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_mq_user();
