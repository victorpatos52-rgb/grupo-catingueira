-- ============================================================
-- MIGRATION 028 — RLS: usuário calculado uma vez por consulta + multiloja
-- JÁ APLICADA no banco em 30/11/2026 (pelo conector Supabase).
-- Este arquivo existe para o repositório ficar igual ao banco.
--
-- O que mudou:
--   - Em todas as policies do schema public, auth.uid() virou
--     (select auth.uid()): o Postgres calcula uma vez por consulta, não
--     uma vez por linha (Supabase Advisor: auth_rls_initplan — 15 casos).
--   - leads_por_loja (leads) e usuario_ve_sua_loja (veiculos), que ainda
--     comparavam com usuarios_perfil.loja_id (só a loja padrão), passaram
--     a usar privado.usuario_acessa_loja(loja_id) — vale para quem tem
--     acesso às duas lojas (024).
--   - Backup das definições antigas em privado.backup_policies_028.
--
-- Idempotente: rodar de novo não muda nada (o texto já está convertido).
-- ============================================================

create table if not exists privado.backup_policies_028 (
  id bigserial primary key,
  tabela text, politica text, qual text, with_check text, salvo_em timestamptz default now()
);

insert into privado.backup_policies_028 (tabela, politica, qual, with_check)
select tablename, policyname, qual, with_check from pg_policies
where schemaname = 'public'
  and (coalesce(qual,'') || coalesce(with_check,'')) ~ 'auth\.uid\(\)'
  and (coalesce(qual,'') || coalesce(with_check,'')) !~ '\( SELECT auth\.uid\(\) AS uid\)';

do $$
declare
  r record;
  q text;
  w text;
  sql text;
begin
  for r in
    select tablename, policyname, qual, with_check from pg_policies
    where schemaname = 'public' and (coalesce(qual,'') || coalesce(with_check,'')) ~ 'auth\.uid\(\)'
  loop
    if r.tablename in ('leads', 'veiculos') and r.qual ~ 'usuarios_perfil\.loja_id' then
      q := 'privado.usuario_acessa_loja(loja_id)';
      w := null;
    else
      q := replace(replace(replace(r.qual, '( SELECT auth.uid() AS uid)', '§U§'), 'auth.uid()', '(select auth.uid())'), '§U§', '(select auth.uid())');
      w := case when r.with_check is null then null else
           replace(replace(replace(r.with_check, '( SELECT auth.uid() AS uid)', '§U§'), 'auth.uid()', '(select auth.uid())'), '§U§', '(select auth.uid())') end;
    end if;

    sql := format('alter policy %I on public.%I using (%s)', r.policyname, r.tablename, q);
    if w is not null then
      sql := sql || format(' with check (%s)', w);
    end if;
    execute sql;
  end loop;
end $$;

-- ROLLBACK (comentado): recria cada policy com o texto salvo no backup.
-- do $$ declare r record; begin
--   for r in select distinct on (tabela, politica) * from privado.backup_policies_028 order by tabela, politica, id loop
--     execute format('alter policy %I on public.%I using (%s)', r.politica, r.tabela, r.qual)
--       || case when r.with_check is null then '' else format(' with check (%s)', r.with_check) end;
--   end loop;
-- end $$;
