-- Fase F (01/12/2026): só o servidor (service_role) gera número de venda;
-- usuário logado não chama a função direto pela API.
revoke execute on function public.gerar_numero_venda(uuid) from public, anon, authenticated;
grant execute on function public.gerar_numero_venda(uuid) to service_role;
