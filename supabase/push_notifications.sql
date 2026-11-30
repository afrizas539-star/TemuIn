-- ==============================================================================
-- SKEMA PUSH NOTIFICATION TEMUIN (SPRINT 09 / WEEK 11)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. TABEL PUSH_TOKENS
CREATE TABLE IF NOT EXISTS public.push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT,
  device_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT push_tokens_token_unique UNIQUE (token)
);

-- Index untuk mempercepat pencarian token aktif berdasarkan user_id
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id
  ON public.push_tokens(user_id);

CREATE INDEX IF NOT EXISTS idx_push_tokens_active_user
  ON public.push_tokens(user_id, is_active)
  WHERE is_active = true;

-- 2. TRIGGER OTOMATIS UNTUK updated_at
CREATE OR REPLACE FUNCTION public.set_push_tokens_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_push_tokens_updated_at ON public.push_tokens;
CREATE TRIGGER trg_push_tokens_updated_at
  BEFORE UPDATE ON public.push_tokens
  FOR EACH ROW
  EXECUTE PROCEDURE public.set_push_tokens_updated_at();

-- 3. ROW LEVEL SECURITY (RLS)
-- Pengguna login hanya boleh mengakses baris miliknya sendiri (user_id = auth.uid()).
-- Pembacaan lintas user dilakukan oleh Edge Function menggunakan service_role key.
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Pengguna dapat melihat token miliknya sendiri" ON public.push_tokens;
CREATE POLICY "Pengguna dapat melihat token miliknya sendiri"
  ON public.push_tokens FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Pengguna dapat mendaftarkan token miliknya sendiri" ON public.push_tokens;
CREATE POLICY "Pengguna dapat mendaftarkan token miliknya sendiri"
  ON public.push_tokens FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Pengguna dapat memperbarui token miliknya sendiri" ON public.push_tokens;
CREATE POLICY "Pengguna dapat memperbarui token miliknya sendiri"
  ON public.push_tokens FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Pengguna dapat menghapus token miliknya sendiri" ON public.push_tokens;
CREATE POLICY "Pengguna dapat menghapus token miliknya sendiri"
  ON public.push_tokens FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 4. FUNGSI RPC AMAN UNTUK MEMINDAHKAN KEPEMILIKAN TOKEN DI PERANGKAT YANG SAMA
-- Berguna bila akun sebelumnya tidak sempat logout (mis. reinstall/clear data),
-- lalu akun baru login di perangkat fisik yang sama dan mendapat Expo Push Token identik.
CREATE OR REPLACE FUNCTION public.claim_device_push_token(
  p_token TEXT,
  p_platform TEXT DEFAULT NULL,
  p_device_name TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan untuk mendaftarkan push token.';
  END IF;

  IF p_token IS NULL OR (
    p_token NOT LIKE 'ExponentPushToken[%]' AND
    p_token NOT LIKE 'ExpoPushToken[%]'
  ) THEN
    RAISE EXCEPTION 'Format Expo Push Token tidak valid.';
  END IF;

  INSERT INTO public.push_tokens (
    user_id,
    token,
    platform,
    device_name,
    is_active,
    updated_at
  )
  VALUES (
    auth.uid(),
    p_token,
    p_platform,
    p_device_name,
    true,
    timezone('utc'::text, now())
  )
  ON CONFLICT (token) DO UPDATE SET
    user_id = auth.uid(),
    platform = COALESCE(EXCLUDED.platform, public.push_tokens.platform),
    device_name = COALESCE(EXCLUDED.device_name, public.push_tokens.device_name),
    is_active = true,
    updated_at = timezone('utc'::text, now());
END;
$$;

REVOKE ALL ON FUNCTION public.claim_device_push_token(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_device_push_token(TEXT, TEXT, TEXT) TO authenticated;

-- ==============================================================================
-- 5. DEPLOY EDGE FUNCTION & AKTIFKAN DATABASE WEBHOOK (SQL)
-- ==============================================================================
-- 1. Deploy Edge Function `send-push` (aman dengan --no-verify-jwt karena fungsi
--    memvalidasi sendiri via header `x-webhook-secret` atau JWT admin aktif):
--      supabase functions deploy send-push --no-verify-jwt
--
-- 2. Set secret webhook pada Supabase Edge Function:
--      supabase secrets set WEBHOOK_SECRET=<isi-secret-acak-anda>
--
-- 3. Buat trigger Database Webhook secara otomatis lewat SQL dengan menjalankan
--    file `supabase/notification_triggers.sql` di Supabase SQL Editor
--    (ganti placeholder `<PROJECT_REF>` dan `<WEBHOOK_SECRET>` sebelum eksekusi).
-- ==============================================================================
