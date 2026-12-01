-- ============================================================
-- MIGRATION 027 — Saúde do banco: índices nas FKs + segurança
-- JÁ APLICADA no banco em 30/11/2026 (pelo conector Supabase).
-- Este arquivo existe para o repositório ficar igual ao banco.
-- Idempotente: pode rodar de novo sem efeito.
-- ============================================================

-- 1) Índice em toda chave estrangeira do schema public que não tinha índice
--    (Supabase Advisor: unindexed_foreign_keys — 27 casos).
do $$
declare
  r record;
  cols text;
  idx text;
begin
  for r in
    select c.conname, c.conrelid, c.conkey, cl.relname
    from pg_constraint c
    join pg_class cl on cl.oid = c.conrelid
    join pg_namespace n on n.oid = cl.relnamespace
    where c.contype = 'f' and n.nspname = 'public'
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid
          and (i.indkey::int2[])[0:array_length(c.conkey,1)-1] = c.conkey
      )
  loop
    select string_agg(quote_ident(a.attname), ', ' order by k.ord) into cols
    from unnest(r.conkey) with ordinality k(attnum, ord)
    join pg_attribute a on a.attrelid = r.conrelid and a.attnum = k.attnum;
    idx := left('idx_' || r.conname, 63);
    execute format('create index if not exists %I on public.%I (%s)', idx, r.relname, cols);
  end loop;
end $$;

-- 2) Número de venda: visitante anônimo não pode chamar a função.
revoke execute on function public.gerar_numero_venda(uuid) from anon, public;

-- 3) Tabela financeira duplicada e vazia (o sistema usa financeiro_veiculos):
--    renomeada, não apagada.
do $$
begin
  if to_regclass('public.financeiro_veiculo') is not null
     and not exists (select 1 from public.financeiro_veiculo) then
    alter table public.financeiro_veiculo rename to financeiro_veiculo_legado;
  end if;
end $$;

-- ROLLBACK (comentado)
-- alter table public.financeiro_veiculo_legado rename to financeiro_veiculo;
-- grant execute on function public.gerar_numero_venda(uuid) to anon;
-- (índices podem ficar; para remover: drop index if exists public.idx_<nome_da_fk>;)
