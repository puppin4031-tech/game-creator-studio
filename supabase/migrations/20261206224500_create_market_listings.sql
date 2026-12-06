-- Player-to-Player Trading Post Marketplace (`장터`) supporting Shell Currency and Material Barter.

CREATE TABLE IF NOT EXISTS public.market_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_nickname text NOT NULL,
  item_id text NOT NULL,
  item_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  item_category text NOT NULL DEFAULT 'material' CHECK (item_category IN ('material', 'gear', 'custom', 'rare')),
  rarity text NOT NULL DEFAULT 'common',
  stats_summary text,
  custom_item_json jsonb,
  payment_type text NOT NULL DEFAULT 'shell' CHECK (payment_type IN ('shell', 'barter')),
  price_shells integer CHECK (price_shells IS NULL OR price_shells > 0),
  barter_item_id text,
  barter_quantity integer CHECK (barter_quantity IS NULL OR barter_quantity > 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold_unclaimed', 'claimed', 'cancelled')),
  buyer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_nickname text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sold_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_market_listings_active_created
  ON public.market_listings (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_market_listings_seller
  ON public.market_listings (seller_id, status, created_at DESC);

ALTER TABLE public.market_listings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_listings' AND policyname = 'market_listings_select_visible'
  ) THEN
    CREATE POLICY market_listings_select_visible
      ON public.market_listings
      FOR SELECT
      USING (status = 'active' OR auth.uid() = seller_id OR auth.uid() = buyer_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_listings' AND policyname = 'market_listings_insert_own'
  ) THEN
    CREATE POLICY market_listings_insert_own
      ON public.market_listings
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = seller_id AND status = 'active');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_listings' AND policyname = 'market_listings_update_seller'
  ) THEN
    CREATE POLICY market_listings_update_seller
      ON public.market_listings
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = seller_id)
      WITH CHECK (auth.uid() = seller_id);
  END IF;
END $$;

-- Atomic purchase RPC preventing double-buy race conditions
CREATE OR REPLACE FUNCTION public.purchase_market_listing(
  p_listing_id uuid,
  p_buyer_nickname text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.market_listings%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_AUTHENTICATED');
  END IF;

  UPDATE public.market_listings
  SET status = 'sold_unclaimed',
      buyer_id = v_uid,
      buyer_nickname = COALESCE(NULLIF(trim(p_buyer_nickname), ''), '원시인'),
      sold_at = now()
  WHERE id = p_listing_id
    AND status = 'active'
    AND seller_id <> v_uid
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ALREADY_SOLD_OR_OWN_LISTING');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'listing', to_jsonb(v_row)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.purchase_market_listing(uuid, text) TO authenticated;
