-- Shared exam, curriculum, official update, and governance schema (Phase 4)
-- Public reads are strictly restricted to `publication_status = 'published'`
-- and non-`unverified` records. Writes are restricted to service/admin roles.

CREATE TABLE public.sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (length(trim(slug)) BETWEEN 2 AND 80),
  authority_name text NOT NULL CHECK (length(trim(authority_name)) BETWEEN 2 AND 160),
  domain text NOT NULL CHECK (length(trim(domain)) BETWEEN 3 AND 120),
  source_type text NOT NULL CHECK (
    source_type IN (
      'official_primary',
      'official_mirror',
      'trusted_secondary',
      'admin_curated',
      'unverified'
    )
  ),
  base_url text NOT NULL CHECK (base_url ~* '^https?://'),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'in_review', 'published', 'archived')
  ),
  reviewed_by text,
  reviewed_at_ms bigint CHECK (reviewed_at_ms IS NULL OR reviewed_at_ms >= 0),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE TABLE public.exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (length(trim(code)) BETWEEN 2 AND 40),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  category text NOT NULL CHECK (length(trim(category)) BETWEEN 2 AND 80),
  level text NOT NULL CHECK (length(trim(level)) BETWEEN 2 AND 80),
  summary text NOT NULL CHECK (length(trim(summary)) >= 1),
  source_id uuid NOT NULL REFERENCES public.sources (id),
  source_url text NOT NULL CHECK (source_url ~* '^https?://'),
  source_type text NOT NULL CHECK (
    source_type IN (
      'official_primary',
      'official_mirror',
      'trusted_secondary',
      'admin_curated',
      'unverified'
    )
  ),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'in_review', 'published', 'archived')
  ),
  version text NOT NULL CHECK (length(trim(version)) BETWEEN 1 AND 40),
  effective_date date,
  reviewed_by text,
  reviewed_at_ms bigint CHECK (reviewed_at_ms IS NULL OR reviewed_at_ms >= 0),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE TABLE public.curriculum_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES public.exams (id) ON DELETE CASCADE,
  version_label text NOT NULL CHECK (length(trim(version_label)) BETWEEN 1 AND 60),
  effective_intake text,
  source_id uuid NOT NULL REFERENCES public.sources (id),
  source_url text NOT NULL CHECK (source_url ~* '^https?://'),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'in_review', 'published', 'archived')
  ),
  reviewed_by text,
  reviewed_at_ms bigint CHECK (reviewed_at_ms IS NULL OR reviewed_at_ms >= 0),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0),
  UNIQUE (exam_id, version_label)
);

CREATE TABLE public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  curriculum_version_id uuid NOT NULL REFERENCES public.curriculum_versions (id) ON DELETE CASCADE,
  parent_topic_id uuid REFERENCES public.topics (id) ON DELETE CASCADE,
  topic_code text NOT NULL CHECK (length(trim(topic_code)) BETWEEN 1 AND 60),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  subject_name text NOT NULL CHECK (length(trim(subject_name)) BETWEEN 1 AND 120),
  paper text,
  estimated_minutes integer CHECK (estimated_minutes IS NULL OR estimated_minutes BETWEEN 5 AND 1440),
  is_high_yield boolean NOT NULL DEFAULT false,
  source_type text NOT NULL CHECK (
    source_type IN (
      'official_primary',
      'official_mirror',
      'trusted_secondary',
      'admin_curated',
      'unverified'
    )
  ),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'in_review', 'published', 'archived')
  ),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0),
  UNIQUE (curriculum_version_id, topic_code)
);

CREATE INDEX topics_by_version_subject
  ON public.topics (curriculum_version_id, subject_name, topic_code);

CREATE TABLE public.official_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid REFERENCES public.exams (id) ON DELETE SET NULL,
  source_id uuid NOT NULL REFERENCES public.sources (id),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 200),
  summary text NOT NULL CHECK (length(trim(summary)) >= 1),
  official_url text NOT NULL CHECK (official_url ~* '^https?://'),
  published_date date,
  publication_status text NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'in_review', 'published', 'archived')
  ),
  reviewed_by text,
  reviewed_at_ms bigint CHECK (reviewed_at_ms IS NULL OR reviewed_at_ms >= 0),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0)
);

CREATE TABLE public.publication_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (
    entity_type IN ('source', 'exam', 'curriculum_version', 'topic', 'official_update')
  ),
  entity_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('submitted', 'approved', 'rejected', 'archived')),
  reviewer_name text NOT NULL CHECK (length(trim(reviewer_name)) BETWEEN 2 AND 120),
  notes text,
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0)
);

-- Enable RLS on all shared governance tables
ALTER TABLE public.sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publication_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.sources,
  public.exams,
  public.curriculum_versions,
  public.topics,
  public.official_updates,
  public.publication_reviews
  FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE
  public.sources,
  public.exams,
  public.curriculum_versions,
  public.topics,
  public.official_updates
  TO anon, authenticated;

-- Public/authenticated read policies: ONLY published & verified records
CREATE POLICY sources_select_published
  ON public.sources FOR SELECT TO anon, authenticated
  USING (publication_status = 'published' AND source_type <> 'unverified');

CREATE POLICY exams_select_published
  ON public.exams FOR SELECT TO anon, authenticated
  USING (publication_status = 'published' AND source_type <> 'unverified');

CREATE POLICY curriculum_versions_select_published
  ON public.curriculum_versions FOR SELECT TO anon, authenticated
  USING (publication_status = 'published');

CREATE POLICY topics_select_published
  ON public.topics FOR SELECT TO anon, authenticated
  USING (publication_status = 'published' AND source_type <> 'unverified');

CREATE POLICY official_updates_select_published
  ON public.official_updates FOR SELECT TO anon, authenticated
  USING (publication_status = 'published');
