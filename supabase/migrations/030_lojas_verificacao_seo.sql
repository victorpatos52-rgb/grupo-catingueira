-- MIGRATION 030 — códigos de verificação de domínio por loja (Fase C / SEO).
-- Aplicada pelo conector Supabase em 01/12/2026. Idempotente.
-- Preenchidos em Configurações; saem como <meta> no site da loja:
--   google_site_verification  → Google Search Console (meta google-site-verification)
--   meta_domain_verification  → Meta Business / Facebook (meta facebook-domain-verification)
alter table public.lojas add column if not exists google_site_verification text;
alter table public.lojas add column if not exists meta_domain_verification text;
notify pgrst, 'reload schema';
-- ROLLBACK: alter table public.lojas drop column if exists google_site_verification, drop column if exists meta_domain_verification;
