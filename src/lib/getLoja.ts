import { cache } from 'react'
import { headers } from 'next/headers'
import { unstable_cache } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import type { Loja } from '@/types'
import { TAG_LOJAS, tagLoja } from '@/lib/cache-tags'

/**
 * Resolve a loja (tenant). Se a env var LOJA_SLUG estiver definida, resolve
 * por `lojas.slug` e ignora o Host — útil em dev local. Sem LOJA_SLUG, resolve
 * pelo Host (`lojas.dominio`).
 *
 * Não existe fallback para "qualquer loja" — se nada bater, é erro real de
 * configuração e quem chama trata.
 *
 * Desempenho (Fase 2 parte B):
 *   - `React.cache`: várias chamadas na mesma requisição (layout, metadata,
 *     viewport, página) viram UMA só.
 *   - `unstable_cache`: o registro da loja fica em cache entre requisições,
 *     com tag `lojas` + `loja:<id>`. Salvar Configurações chama
 *     revalidateTag e o site atualiza na hora.
 */

type Campo = 'slug' | 'dominio'

function clienteServico() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

async function buscarLojaNoBanco(campo: Campo, valor: string): Promise<Loja | null> {
  const { data, error } = await clienteServico()
    .from('lojas')
    .select('*')
    .eq(campo, valor)
    .maybeSingle()
  if (error) {
    // Erro do banco não pode ficar em cache como "loja inexistente".
    throw new Error(`[getLoja] erro supabase (${campo}=${valor}): ${error.message}`)
  }
  return (data as Loja | null) ?? null
}

const buscarLojaCacheada = (campo: Campo, valor: string) =>
  unstable_cache(
    () => buscarLojaNoBanco(campo, valor),
    ['loja', campo, valor],
    { tags: [TAG_LOJAS], revalidate: 3600 }
  )()

export const getLoja = cache(async (): Promise<Loja | null> => {
  const lojaSlug = process.env.LOJA_SLUG?.trim()
  let campo: Campo
  let valor: string
  let host = 'localhost'

  if (lojaSlug) {
    campo = 'slug'
    valor = lojaSlug
  } else {
    try {
      const h = await headers()
      host = h.get('x-forwarded-host') || h.get('host') || 'localhost'
    } catch {
      host = 'localhost'
    }
    campo = 'dominio'
    valor = host.replace(/^www\./, '').split(':')[0].trim().toLowerCase()
  }

  try {
    const loja = await buscarLojaCacheada(campo, valor)
    if (!loja) {
      console.error(`[getLoja] nenhuma loja para ${campo}="${valor}" (host="${host}")`)
    }
    return loja
  } catch (err) {
    console.error(`[getLoja] falha ao resolver loja ${campo}="${valor}":`, err)
    return null
  }
})

/** Tag de cache da loja (para quem quiser revalidar uma loja específica). */
export { tagLoja }

/**
 * Todas as lojas (registro completo), para o painel. Fica em cache entre
 * requisições com a tag `lojas` (salvar Configurações invalida). Antes o
 * layout do painel lia a tabela duas vezes a cada tela.
 */
const buscarTodasLojasCacheadas = unstable_cache(
  async (): Promise<Loja[]> => {
    const { data, error } = await clienteServico().from('lojas').select('*').order('nome')
    if (error) throw new Error(`[listarTodasLojas] erro supabase: ${error.message}`)
    const vistos = new Set<string>()
    return ((data ?? []) as Loja[]).filter(l => (vistos.has(l.id) ? false : (vistos.add(l.id), true)))
  },
  ['lojas-todas'],
  { tags: [TAG_LOJAS], revalidate: 3600 }
)

export const listarTodasLojas = cache((): Promise<Loja[]> => buscarTodasLojasCacheadas())
