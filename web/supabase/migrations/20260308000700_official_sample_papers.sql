-- Governed directory of official sample papers, blueprints, OSPE guides, and past-paper links (F13)

CREATE TABLE public.sample_papers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid REFERENCES public.exams (id) ON DELETE SET NULL,
  exam_code text NOT NULL CHECK (length(trim(exam_code)) BETWEEN 2 AND 40),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 200),
  paper_kind text NOT NULL CHECK (
    paper_kind IN ('official_sample', 'official_blueprint', 'past_paper_link', 'ospe_guide')
  ),
  source_type text NOT NULL CHECK (
    source_type IN (
      'official_primary',
      'official_mirror',
      'trusted_secondary',
      'admin_curated',
      'unverified'
    )
  ),
  source_url text NOT NULL CHECK (source_url ~* '^https?://'),
  year_label text,
  publication_status text NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'in_review', 'published', 'archived')
  ),
  reviewed_by text,
  reviewed_at_ms bigint CHECK (reviewed_at_ms IS NULL OR reviewed_at_ms >= 0),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0)
);

CREATE INDEX sample_papers_by_exam_status
  ON public.sample_papers (exam_code, publication_status, created_at_ms DESC);

ALTER TABLE public.sample_papers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sample_papers FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.sample_papers TO anon, authenticated;

CREATE POLICY sample_papers_select_published
  ON public.sample_papers FOR SELECT TO anon, authenticated
  USING (publication_status = 'published' AND source_type <> 'unverified');
