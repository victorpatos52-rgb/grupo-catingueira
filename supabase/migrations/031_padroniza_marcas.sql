-- MIGRATION 031 — padroniza o texto das marcas (Fase C).
-- Aplicada pelo conector Supabase em 01/12/2026 (aprovada pelo Victor).
-- Só muda veiculos.marca (e o modelo do Corolla Cross cadastrado como marca
-- "Corolla"). Cópia anterior em privado.backup_marcas_031.
create table if not exists privado.backup_marcas_031 as select id, marca, modelo, now() salvo_em from public.veiculos where false;
insert into privado.backup_marcas_031 select id, marca, modelo, now() from public.veiculos;
update public.veiculos set modelo = 'Corolla Cross', marca = 'Toyota' where upper(trim(marca)) = 'COROLLA' and upper(trim(modelo)) = 'CROSS';
update public.veiculos set marca = case upper(regexp_replace(trim(marca), '\s+', ' ', 'g'))
  when 'VW' then 'Volkswagen' when 'WV' then 'Volkswagen' when 'VOLKSWAGEN' then 'Volkswagen'
  when 'CHEV' then 'Chevrolet' when 'GM' then 'Chevrolet' when 'CHEVROLET' then 'Chevrolet'
  when 'CAOACHERY' then 'Caoa Chery' when 'CAOA CHERY' then 'Caoa Chery'
  when 'TOYOTA' then 'Toyota' when 'FIAT' then 'Fiat' when 'FORD' then 'Ford' when 'HYUNDAI' then 'Hyundai'
  when 'JEEP' then 'Jeep' when 'NISSAN' then 'Nissan' when 'RENAULT' then 'Renault'
  when 'GWM' then 'GWM' when 'BYD' then 'BYD' when 'GEELY' then 'Geely'
  else trim(marca) end;
-- ROLLBACK: update public.veiculos v set marca = b.marca, modelo = b.modelo
--   from (select distinct on (id) id, marca, modelo from privado.backup_marcas_031 order by id, salvo_em) b where b.id = v.id;
