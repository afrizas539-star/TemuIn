-- Trigger push notification TemuIn (versi berisi secret: JANGAN di-commit ke Git)

-- A. Trigger tabel `items` (laporan kehilangan baru, verifikasi, & barang ditemukan)
DROP TRIGGER IF EXISTS trg_notify_items_push ON public.items;
CREATE TRIGGER trg_notify_items_push
  AFTER INSERT OR UPDATE ON public.items
  FOR EACH ROW
  EXECUTE FUNCTION supabase_functions.http_request(
    'https://tctnywzydimhnhjjaboe.supabase.co/functions/v1/send-push',
    'POST',
    '{"Content-Type":"application/json","x-webhook-secret":"2e9d73b699d85de407f2e00da47805dca65a0355a6152885cfdd9bcaa8b58e19"}',
    '{}',
    '5000'
  );

-- B. Trigger tabel `claims` (klaim baru masuk & hasil verifikasi klaim)
DROP TRIGGER IF EXISTS trg_notify_claims_push ON public.claims;
CREATE TRIGGER trg_notify_claims_push
  AFTER INSERT OR UPDATE ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION supabase_functions.http_request(
    'https://tctnywzydimhnhjjaboe.supabase.co/functions/v1/send-push',
    'POST',
    '{"Content-Type":"application/json","x-webhook-secret":"2e9d73b699d85de407f2e00da47805dca65a0355a6152885cfdd9bcaa8b58e19"}',
    '{}',
    '5000'
  );