import { unstable_cache } from 'next/cache'
import { publicSupabase } from '@/lib/supabase-server'
import { SELECT_VEICULO_PUBLICO, VIEW_VEICULOS_PUBLICOS, type VeiculoPublico } from '@/lib/veiculos-publicos'
import { escaparLike, filtroOrIlike, normalizarTermoBusca } from '@/lib/filtro-busca'
import { TAG_VEICULOS, tagVeiculo, tagVeiculos } from '@/lib/cache-tags'
import { ehNovo } from '@/lib/selo-novo'

// Leituras do site público com cache por loja (Fase 2 parte B).
//
// Tudo aqui usa o client anônimo SEM sessão e a view `veiculos_publicos`
// (só disponíveis, não-rascunho, não-excluídos, colunas seguras). Nada que
// dependa do usuário logado entra em cache.
//
// As actions do admin invalidam as tags `veiculos:<loja>` e `veiculo:<id>`
// (src/lib/revalidar-site.ts). O `revalidate` é só uma rede de segurança.

const REVALIDATE_S = 300

export const POR_PAGINA_ESTOQUE = 24

/** Colunas que o card precisa (o card não usa descrição nem opcionais). */
const SELECT_CARD =
  'id, loja_id, marca, modelo, versao, ano, km, cambio, preco, valor_oferta, status, destaque, fotos, created_at'

export type VeiculoCardDados = Pick<
  VeiculoPublico,
  'id' | 'loja_id' | 'marca' | 'modelo' | 'versao' | 'ano' | 'km' | 'cambio' | 'preco' | 'valor_oferta' | 'status' | 'destaque' | 'fotos' | 'created_at'
>

export interface FiltrosEstoque {
  busca?: string
  marca?: string
  cambio?: string
  combustivel?: string
  ano_min?: string
  ano_max?: string
  preco_min?: string
  preco_max?: string
}

function numeroOuNulo(v?: string, inteiro = false): number | null {
  if (!v) return null
  const n = inteiro ? parseInt(v, 10) : parseFloat(v)
  return Number.isFinite(n) ? n : null
}

/** Destaques da home (até 9); sem destaque marcado, os 9 mais recentes. */
export function buscarDestaquesHome(lojaId: string): Promise<VeiculoCardDados[]> {
  return unstable_cache(
    async () => {
      const sb = publicSupabase()
      const { data, error } = await sb
        .from(VIEW_VEICULOS_PUBLICOS)
        .select(SELECT_CARD)
        .eq('loja_id', lojaId)
        .eq('destaque', true)
        .order('created_at', { ascending: false })
        .limit(9)
      if (error) throw new Error(`[home] destaques: ${error.message}`)
      if (data && data.length > 0) return data as unknown as VeiculoCardDados[]

      const { data: recentes, error: e2 } = await sb
        .from(VIEW_VEICULOS_PUBLICOS)
        .select(SELECT_CARD)
        .eq('loja_id', lojaId)
        .order('created_at', { ascending: false })
        .limit(9)
      if (e2) throw new Error(`[home] recentes: ${e2.message}`)
      return (recentes ?? []) as unknown as VeiculoCardDados[]
    },
    ['home-destaques', lojaId],
    { tags: [TAG_VEICULOS, tagVeiculos(lojaId)], revalidate: REVALIDATE_S }
  )()
}

/** Página do estoque: filtros + paginação (24 por página). */
export function buscarEstoque(
  lojaId: string,
  filtros: FiltrosEstoque,
  pagina: number
): Promise<{ veiculos: VeiculoCardDados[]; total: number }> {
  const f = {
    busca: normalizarTermoBusca(filtros.busca) ?? '',
    marca: normalizarTermoBusca(filtros.marca) ?? '',
    cambio: filtros.cambio ?? '',
    combustivel: filtros.combustivel ?? '',
    ano_min: numeroOuNulo(filtros.ano_min, true),
    ano_max: numeroOuNulo(filtros.ano_max, true),
    preco_min: numeroOuNulo(filtros.preco_min),
    preco_max: numeroOuNulo(filtros.preco_max),
  }
  const pag = Math.max(1, Math.floor(pagina) || 1)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function aplicarFiltros<Q extends { ilike: any; or: any; eq: any; gte: any; lte: any }>(q: Q): Q {
    if (f.marca) q = q.ilike('marca', `%${escaparLike(f.marca)}%`)
    const filtroBusca = filtroOrIlike(['marca', 'modelo', 'versao'], f.busca)
    if (filtroBusca) q = q.or(filtroBusca)
    if (f.cambio) q = q.eq('cambio', f.cambio)
    if (f.combustivel) q = q.eq('combustivel', f.combustivel)
    if (f.ano_min !== null) q = q.gte('ano', f.ano_min)
    if (f.ano_max !== null) q = q.lte('ano', f.ano_max)
    if (f.preco_min !== null) q = q.gte('preco', f.preco_min)
    if (f.preco_max !== null) q = q.lte('preco', f.preco_max)
    return q
  }

  return unstable_cache(
    async () => {
      const inicio = (pag - 1) * POR_PAGINA_ESTOQUE
      let q = publicSupabase()
        .from(VIEW_VEICULOS_PUBLICOS)
        .select(SELECT_CARD, { count: 'exact' })
        .eq('loja_id', lojaId)
        .order('created_at', { ascending: false })
        .range(inicio, inicio + POR_PAGINA_ESTOQUE - 1)

      q = aplicarFiltros(q)

      const { data, error, count } = await q
      if (error && error.code !== 'PGRST103') throw new Error(`[estoque] ${error.message}`)
      if (error) {
        // Página além do fim (PGRST103): volta vazia, mas com o total real,
        // para a página poder mandar o visitante à última página.
        const { count: totalReal } = await aplicarFiltros(
          publicSupabase().from(VIEW_VEICULOS_PUBLICOS).select('id', { count: 'exact', head: true }).eq('loja_id', lojaId)
        )
        return { veiculos: [], total: totalReal ?? 0 }
      }
      return { veiculos: (data ?? []) as unknown as VeiculoCardDados[], total: count ?? 0 }
    },
    ['estoque', lojaId, JSON.stringify(f), String(pag)],
    { tags: [TAG_VEICULOS, tagVeiculos(lojaId)], revalidate: REVALIDATE_S }
  )()
}

export type VeiculoPagina = VeiculoPublico & { vendido_em: string | null }

/**
 * Veículo da página pública: disponível, reservado ou vendido há até 30 dias
 * (view veiculos_pagina_publica, migration 029). Vendido aparece com a tarja
 * "VENDIDO" para continuar atraindo visita pela busca/QR, mas não entra nas
 * listas do site (home/estoque continuam só com disponíveis).
 */
export function buscarVeiculoPublico(id: string): Promise<VeiculoPagina | null> {
  return unstable_cache(
    async () => {
      const { data, error } = await publicSupabase()
        .from('veiculos_pagina_publica')
        .select(`${SELECT_VEICULO_PUBLICO}, vendido_em`)
        .eq('id', id)
        .maybeSingle()
      if (error) throw new Error(`[veiculo] ${error.message}`)
      return (data as unknown as VeiculoPagina | null) ?? null
    },
    ['veiculo-pagina', id],
    { tags: [TAG_VEICULOS, tagVeiculo(id)], revalidate: REVALIDATE_S }
  )()
}

/** "Mais {marca} no estoque": mesma marca primeiro, completa com outros. */
export function buscarSimilares(lojaId: string, veiculoId: string, marca: string): Promise<VeiculoCardDados[]> {
  return unstable_cache(
    async () => {
      const sb = publicSupabase()
      const { data: mesmaMarca, error } = await sb
        .from(VIEW_VEICULOS_PUBLICOS)
        .select(SELECT_CARD)
        .eq('loja_id', lojaId)
        .neq('id', veiculoId)
        .ilike('marca', escaparLike(marca))
        .order('created_at', { ascending: false })
        .limit(3)
      if (error) throw new Error(`[similares] ${error.message}`)
      const lista = (mesmaMarca ?? []) as unknown as VeiculoCardDados[]
      if (lista.length >= 3) return lista

      const excluir = [veiculoId, ...lista.map((v) => v.id)]
      const { data: outros, error: e2 } = await sb
        .from(VIEW_VEICULOS_PUBLICOS)
        .select(SELECT_CARD)
        .eq('loja_id', lojaId)
        .not('id', 'in', `(${excluir.join(',')})`)
        .order('created_at', { ascending: false })
        .limit(3 - lista.length)
      if (e2) throw new Error(`[similares] ${e2.message}`)
      return [...lista, ...((outros ?? []) as unknown as VeiculoCardDados[])]
    },
    ['similares', lojaId, veiculoId, marca.toLowerCase()],
    { tags: [TAG_VEICULOS, tagVeiculos(lojaId), tagVeiculo(veiculoId)], revalidate: REVALIDATE_S }
  )()
}

/** Marcas com carro disponível na loja (para o filtro do estoque e da home). */
export function buscarMarcasDisponiveis(lojaId: string): Promise<{ marca: string; total: number }[]> {
  return unstable_cache(
    async () => {
      const { data, error } = await publicSupabase()
        .from(VIEW_VEICULOS_PUBLICOS)
        .select('marca')
        .eq('loja_id', lojaId)
      if (error) throw new Error(`[marcas] ${error.message}`)
      const contagem = new Map<string, number>()
      for (const r of (data ?? []) as { marca: string }[]) {
        const m = (r.marca ?? '').trim()
        if (m) contagem.set(m, (contagem.get(m) ?? 0) + 1)
      }
      return [...contagem.entries()]
        .map(([marca, total]) => ({ marca, total }))
        .sort((a, b) => a.marca.localeCompare(b.marca, 'pt-BR'))
    },
    ['marcas-disponiveis', lojaId],
    { tags: [TAG_VEICULOS, tagVeiculos(lojaId)], revalidate: REVALIDATE_S }
  )()
}


/**
 * Carros da home (todos os disponíveis da loja, até 60) na ordem: recém-
 * cadastrados (selo NOVO) primeiro, depois destaques, depois os mais recentes.
 * O filtro por marca da home trabalha em cima desta lista.
 */
export function buscarEstoqueHome(lojaId: string): Promise<VeiculoCardDados[]> {
  return unstable_cache(
    async () => {
      const { data, error } = await publicSupabase()
        .from(VIEW_VEICULOS_PUBLICOS)
        .select(SELECT_CARD)
        .eq('loja_id', lojaId)
        .order('created_at', { ascending: false })
        .limit(60)
      if (error) throw new Error(`[home] estoque: ${error.message}`)
      const lista = (data ?? []) as unknown as VeiculoCardDados[]
      const agora = Date.now()
      const peso = (v: VeiculoCardDados) => (ehNovo(v.created_at, agora) ? 0 : v.destaque ? 1 : 2)
      return [...lista].sort((a, b) => peso(a) - peso(b) || (b.created_at ?? '').localeCompare(a.created_at ?? ''))
    },
    ['home-estoque', lojaId],
    { tags: [TAG_VEICULOS, tagVeiculos(lojaId)], revalidate: REVALIDATE_S }
  )()
}
