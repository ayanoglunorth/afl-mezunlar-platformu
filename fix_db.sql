-- 1. Create enum if not exists
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('student', 'alumni', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Create profiles table if not exists
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'student',
  avatar_url TEXT,
  university TEXT,
  department TEXT,
  interests TEXT[] DEFAULT '{}',
  graduation_year INTEGER,
  student_number TEXT,
  field_of_study TEXT,
  bio TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  is_profile_complete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Add all the new columns safely
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS current_grade text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS target_field text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS target_departments text[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS target_universities text[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS mentorship_expectations text[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS education_status text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_working boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS company_name text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS company_logo text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS linkedin_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS mentorship_capacity integer DEFAULT 1;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS mentorship_topics text[];

-- 4. Recreate the trigger function properly
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'student')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Drop and recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
