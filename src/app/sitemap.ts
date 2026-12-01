import type { MetadataRoute } from 'next'
import { getLoja } from '@/lib/getLoja'
import { publicSupabase } from '@/lib/supabase-server'
import { caminhoVeiculo, siteUrl } from '@/lib/seo'

// sitemap.xml por loja (domínio): páginas fixas + cada carro disponível,
// reservado e vendido há até 30 dias (view veiculos_pagina_publica).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const loja = await getLoja()
  if (!loja) return []
  const base = siteUrl(loja)
  const agora = new Date()

  const fixas: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: agora, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/estoque`, lastModified: agora, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/sobre`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/localizacao`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/contato`, changeFrequency: 'monthly', priority: 0.5 },
  ]

  const { data, error } = await publicSupabase()
    .from('veiculos_pagina_publica')
    .select('id, marca, modelo, versao, ano, status, created_at, fotos')
    .eq('loja_id', loja.id)
    .order('created_at', { ascending: false })
    .limit(2000)
  if (error) {
    console.error('[sitemap] erro ao listar veículos:', error.message)
    return fixas
  }

  const carros: MetadataRoute.Sitemap = (data ?? []).map(v => ({
    url: `${base}${caminhoVeiculo(v)}`,
    lastModified: v.created_at ? new Date(v.created_at) : agora,
    changeFrequency: v.status === 'disponivel' ? 'weekly' : 'monthly',
    priority: v.status === 'disponivel' ? 0.8 : 0.4,
    ...(v.fotos?.[0] ? { images: [v.fotos[0]] } : {}),
  }))

  return [...fixas, ...carros]
}
