import type { MetadataRoute } from 'next'
import { getLoja } from '@/lib/getLoja'
import { siteUrl } from '@/lib/seo'

// robots.txt por loja: libera o site público e bloqueia painel, APIs e login.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const loja = await getLoja()
  if (!loja) return { rules: { userAgent: '*', disallow: '/' } }
  const base = siteUrl(loja)
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/login'] },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
