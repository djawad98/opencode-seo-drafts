CREATE TABLE IF NOT EXISTS draft_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  state text NOT NULL CHECK (state IN ('ready', 'manual-review', 'submitting', 'submitted')),
  draft jsonb,
  reason text,
  wordpress_post_id bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (state = 'manual-review' AND draft IS NULL AND reason IS NOT NULL) OR
    (state <> 'manual-review' AND draft IS NOT NULL AND reason IS NULL)
  ),
  CHECK ((state = 'submitted') = (wordpress_post_id IS NOT NULL))
);
