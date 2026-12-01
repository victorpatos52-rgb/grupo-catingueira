import type { Loja } from '@/types'

// SEO do site público (Fase C).
//
// URL do veículo com nome legível: /veiculo/toyota-hilux-srx-2021-<uuid>.
// O UUID no fim continua sendo a chave; links antigos (/veiculo/<uuid>, QR
// das fichas impressas) seguem funcionando e apontam o canonical para a
// URL nova.

const RE_UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function siteUrl(loja: Pick<Loja, 'dominio'> | null | undefined): string {
  const d = (loja?.dominio ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '')
  return d ? `https://www.${d}` : 'https://www.catingueiramultimarcas.com.br'
}

function slugificar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function slugVeiculo(v: { id: string; marca: string; modelo: string; versao?: string | null; ano?: number | null }): string {
  const nome = slugificar([v.marca, v.modelo, v.versao, v.ano].filter(Boolean).join(' '))
  return nome ? `${nome}-${v.id}` : v.id
}

export function caminhoVeiculo(v: Parameters<typeof slugVeiculo>[0]): string {
  return `/veiculo/${slugVeiculo(v)}`
}

/** Extrai o UUID do parâmetro (aceita "<uuid>" ou "<nome>-<uuid>"). */
export function idDoParametro(param: string): string | null {
  const m = decodeURIComponent(param).match(RE_UUID)
  return m ? m[0].toLowerCase() : null
}

export function telefoneE164(n: string | null | undefined): string | null {
  const d = (n ?? '').replace(/\D/g, '')
  if (d.length < 10) return null
  return `+55${d.length > 11 ? d.slice(-11) : d}`
}

export function instagramUrl(ig: string | null | undefined): string | null {
  const u = (ig ?? '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/.*$/, '')
  return u ? `https://www.instagram.com/${u}/` : null
}

/** Imagem padrão de compartilhamento da loja (capa da home, senão o logo). */
export function imagemCompartilhamento(loja: Loja): string {
  const hero = loja.imagens_landing?.hero
  if (hero) return hero
  const logo = loja.logo_url ?? '/logo-catingueira.png'
  return logo.startsWith('http') ? logo : `${siteUrl(loja)}${logo.startsWith('/') ? '' : '/'}${logo}`
}

/** Texto curto, sem quebras, para meta description (até 160 caracteres). */
export function descricaoCurta(texto: string | null | undefined, fallback: string): string {
  const t = (texto ?? '').replace(/\s+/g, ' ').trim() || fallback
  return t.length > 160 ? `${t.slice(0, 157).replace(/\s+\S*$/, '')}…` : t
}

/** JSON-LD seguro para <script type="application/ld+json">. */
export function jsonLd(dados: unknown): string {
  return JSON.stringify(dados).replace(/</g, '\\u003c')
}

/** Link "Como chegar" no Google Maps (rota até a loja). */
export function comoChegarUrl(loja: Pick<Loja, 'maps_url' | 'endereco' | 'cidade' | 'estado' | 'nome'>): string {
  const maps = (loja.maps_url ?? '').trim()
  // Link comum do Maps (não o de "incorporar") abre direto.
  if (/^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(maps) && !/\/embed/i.test(maps)) return maps
  const destino = [loja.nome, loja.endereco, loja.cidade, loja.estado].filter(Boolean).join(', ')
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}`
}
