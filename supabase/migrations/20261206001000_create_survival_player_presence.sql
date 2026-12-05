-- Lightweight nearby-player presence table for server-side 500m bounding-box queries.
-- Stores ONLY minimal render columns (never full save JSON / inventory / quest blobs).

CREATE TABLE IF NOT EXISTS public.survival_player_presence (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  level integer NOT NULL DEFAULT 1,
  dominant_affinity text,
  sprite_key text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Fast bounding-box + recency lookup for 500m nearby-player queries
CREATE INDEX IF NOT EXISTS idx_survival_player_presence_geo_recent
  ON public.survival_player_presence (lat, lng, updated_at DESC);

ALTER TABLE public.survival_player_presence ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'survival_player_presence'
      AND policyname = 'survival_player_presence_select_active'
  ) THEN
    CREATE POLICY survival_player_presence_select_active
      ON public.survival_player_presence
      FOR SELECT
      TO authenticated
      USING (updated_at >= now() - interval '5 minutes');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'survival_player_presence'
      AND policyname = 'survival_player_presence_upsert_own'
  ) THEN
    CREATE POLICY survival_player_presence_upsert_own
      ON public.survival_player_presence
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'survival_player_presence'
      AND policyname = 'survival_player_presence_update_own'
  ) THEN
    CREATE POLICY survival_player_presence_update_own
      ON public.survival_player_presence
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = id)
      WITH CHECK (auth.uid() = id);
  END IF;
END $$;
