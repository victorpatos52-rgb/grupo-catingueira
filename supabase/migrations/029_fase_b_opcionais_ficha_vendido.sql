-- ============================================================
-- MIGRATION 029 — Fase B (veículo): opcionais editáveis, textos da ficha,
-- página pública de vendido/reservado.
-- Aplicada pelo conector Supabase em 01/12/2026. Idempotente.
-- ============================================================

-- 1) OPCIONAIS por loja (cadastro editável em Configurações).
--    veiculos.opcionais continua text[] com os NOMES (nenhum dado migra).
--    Renomear um opcional atualiza os veículos da loja (action do admin).
create table if not exists public.opcionais (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas(id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 60),
  ordem integer not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists opcionais_loja_nome_uk on public.opcionais (loja_id, lower(btrim(nome)));
create index if not exists idx_opcionais_loja on public.opcionais (loja_id, ordem);

alter table public.opcionais enable row level security;
revoke all on public.opcionais from anon;
drop policy if exists "equipe le opcionais da loja" on public.opcionais;
create policy "equipe le opcionais da loja" on public.opcionais
  for select to authenticated using (privado.usuario_acessa_loja(loja_id));
-- Escrita só pelo servidor (service role), com a checagem de perfil no código.

-- Carga inicial: a lista padrão que estava fixa no formulário, nas duas lojas.
insert into public.opcionais (loja_id, nome, ordem)
select l.id, o.nome, o.ordem
from public.lojas l
cross join (values
  ('Ar-condicionado',1),('Direção hidráulica',2),('Direção elétrica',3),('Vidro elétrico',4),
  ('Trava elétrica',5),('Airbag',6),('ABS',7),('Câmera de ré',8),('Sensor de ré',9),
  ('Central multimídia',10),('Bluetooth',11),('GPS',12),('Bancos de couro',13),('Teto solar',14),
  ('Rodas de liga leve',15),('Farol de milha',16),('Farol LED',17),('Alarme',18),
  ('Piloto automático',19),('Controle de estabilidade',20),('Start/Stop',21)
) as o(nome, ordem)
on conflict do nothing;

-- 2) Textos da ficha impressa, por loja.
alter table public.lojas add column if not exists ficha_pagamento text;
alter table public.lojas add column if not exists ficha_troca text;
update public.lojas set ficha_pagamento = 'À vista, Pix, financiamento e consórcio' where ficha_pagamento is null;
update public.lojas set ficha_troca = 'Carro e moto' where ficha_troca is null;

-- 3) Data em que o veículo virou "vendido" (janela de 30 dias no site).
alter table public.veiculos add column if not exists vendido_em timestamptz;

create or replace function privado.marcar_vendido_em()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'vendido' and (tg_op = 'INSERT' or old.status is distinct from 'vendido') then
    new.vendido_em := coalesce(new.vendido_em, now());
  elsif new.status <> 'vendido' then
    new.vendido_em := null;
  end if;
  return new;
end $$;

drop trigger if exists trg_veiculos_vendido_em on public.veiculos;
create trigger trg_veiculos_vendido_em
  before insert or update of status on public.veiculos
  for each row execute function privado.marcar_vendido_em();

-- Já vendidos: usa a data da venda finalizada mais recente (sem venda: fica nulo
-- e o carro não aparece no site — só os vendidos daqui pra frente).
update public.veiculos v
set vendido_em = (vd.data_venda + coalesce(vd.hora_venda, time '12:00')) at time zone 'America/Fortaleza'
from (
  select distinct on (veiculo_id) veiculo_id, data_venda, hora_venda
  from public.vendas where status = 'finalizada' and data_venda is not null
  order by veiculo_id, data_venda desc
) vd
where vd.veiculo_id = v.id and v.status = 'vendido' and v.vendido_em is null;

-- 4) View da PÁGINA pública do veículo: disponível, reservado, ou vendido há
--    até 30 dias. As listas do site (home/estoque) continuam na
--    veiculos_publicos, só com disponíveis. Mesmas colunas seguras + vendido_em.
create or replace view public.veiculos_pagina_publica with (security_barrier = true) as
select id, loja_id, marca, modelo, versao, ano, cor, km, combustivel, cambio, preco,
       valor_oferta, tipo, portas, descricao, opcionais, status, destaque, fotos,
       created_at, ano_fabricacao, ano_modelo, condicao, vendido_em
from public.veiculos
where rascunho = false and excluido = false
  and (status in ('disponivel', 'reservado')
       or (status = 'vendido' and vendido_em > now() - interval '30 days'));

revoke all on public.veiculos_pagina_publica from public, anon, authenticated;
grant select on public.veiculos_pagina_publica to anon, authenticated;

-- ROLLBACK (comentado)
-- drop view if exists public.veiculos_pagina_publica;
-- drop trigger if exists trg_veiculos_vendido_em on public.veiculos;
-- drop function if exists privado.marcar_vendido_em();
-- alter table public.veiculos drop column if exists vendido_em;
-- alter table public.lojas drop column if exists ficha_pagamento, drop column if exists ficha_troca;
-- drop table if exists public.opcionais;
