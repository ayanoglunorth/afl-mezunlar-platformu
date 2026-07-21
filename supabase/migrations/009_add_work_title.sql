-- Add the missing work_title column
ALTER TABLE profiles
ADD COLUMN work_title text;
