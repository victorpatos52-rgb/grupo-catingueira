import { redirect } from 'next/navigation'
import { exigirPerfilPagina } from '@/lib/sessao'
import { adminSupabase } from '@/lib/supabase-server'
import { obterLojaAtivaId } from '@/lib/loja-ativa'
import type { UsuarioPerfil, Venda } from '@/types'
import VendasClient from './VendasClient'

export default async function VendasPage() {
  // Sessão validada pelo proxy e perfil lido uma vez por requisição
  // (lib/sessao.ts) — esta página não fala com o Supabase Auth.
  const perfil = await exigirPerfilPagina()
  const lojaId = await obterLojaAtivaId(perfil)

  const admin = adminSupabase()
  const { data } = await admin
    .from('vendas')
    .select('id, status, numero_venda, data_venda, created_at, comprador_nome, comprador_cpf, valor_venda, veiculo:veiculos(id,marca,modelo,ano,fotos), vendedor:usuarios_perfil(nome)')
    .eq('loja_id', lojaId)
    .order('created_at', { ascending: false })

  // Só as colunas que a lista mostra (antes vinham as ~60 colunas da venda e
  // todos os dados do veículo). Mantém só a capa do veículo.
  const vendas = ((data ?? []) as unknown as Venda[]).map(v => ({
    ...v,
    veiculo: v.veiculo ? { ...v.veiculo, fotos: (v.veiculo.fotos ?? []).slice(0, 1) } : v.veiculo,
  })) as Venda[]

  return <VendasClient perfil={perfil} vendas={vendas} lojaId={lojaId} />
}
