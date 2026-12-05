-- Optional personalisation fields. They remain self-reported and never determine exam eligibility.
ALTER TABLE public.user_profiles
  ADD COLUMN target_exam_code text,
  ADD COLUMN specialty_interest text,
  ADD COLUMN mbbs_year smallint CHECK (mbbs_year BETWEEN 1 AND 5),
  ADD COLUMN duty_pattern text CHECK (duty_pattern IN ('none', 'regular', 'rotating', 'on_call', 'other')),
  ADD COLUMN available_hours_per_week smallint CHECK (available_hours_per_week BETWEEN 1 AND 112),
  ADD COLUMN resource_preference text CHECK (resource_preference IN ('books', 'videos', 'questions', 'mixed', 'unsure'));
