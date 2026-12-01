import { revalidateTag } from 'next/cache'
import { TAG_LOJAS, TAG_VEICULOS, tagVeiculo } from '@/lib/cache-tags'

// Chamado pelas actions do admin depois de gravar (Fase 2 parte B). Expira o
// cache na hora: a próxima visita ao site já busca o dado novo. Nunca derruba
// a action — se falhar, o cache expira sozinho em até 5 minutos.
//
// São só duas lojas: invalidar as listas das duas é barato e evita esquecer
// a loja de destino numa transferência ou a de origem de uma troca.

function revalidar(tag: string) {
  try {
    revalidateTag(tag, { expire: 0 })
  } catch (err) {
    console.error(`[revalidar-site] falha ao revalidar tag ${tag}:`, err)
  }
}

/** Veículo mudou (dados, fotos, status, destaque, publicação, exclusão, venda, troca, transferência). */
export function revalidarVeiculosSite(...veiculoIds: (string | null | undefined)[]) {
  revalidar(TAG_VEICULOS)
  for (const id of new Set(veiculoIds.filter((x): x is string => !!x))) revalidar(tagVeiculo(id))
}

/** Dados da loja mudaram (Configurações). */
export function revalidarLojaSite() {
  revalidar(TAG_LOJAS)
}
