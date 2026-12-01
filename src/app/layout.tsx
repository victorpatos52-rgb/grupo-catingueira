import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { Barlow, Barlow_Condensed } from 'next/font/google'
import { GoogleAnalytics } from '@next/third-parties/google'
import './globals.css'
import { getLoja } from '@/lib/getLoja'
import { getTenantLogoUrl, getTenantStartupImages } from '@/lib/tenant-assets'
import { LojaProvider } from '@/contexts/LojaContext'
import { descricaoCurta, imagemCompartilhamento, instagramUrl, jsonLd, siteUrl, telefoneE164 } from '@/lib/seo'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import WhatsAppFab from '@/components/layout/WhatsAppFab'
import PwaServiceWorker from '@/components/PwaServiceWorker'

// 500 (font-medium) não é usado nas páginas públicas, mas é usado em ~25
// arquivos do admin — mesma fonte global (body/globals.css), então fica.
const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal'],
  variable: '--font-barlow',
  display: 'swap',
})

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  style: ['normal', 'italic'],
  variable: '--font-barlow-condensed',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  const loja = await getLoja()
  const nome = loja?.nome ?? 'Catingueira Multimarcas'
  const cidade = loja?.cidade ? `${loja.cidade.charAt(0)}${loja.cidade.slice(1).toLowerCase()}` : 'Patos'
  const uf = loja?.estado ?? 'PB'
  const base = siteUrl(loja)
  const descricao = descricaoCurta(
    loja?.sobre,
    `Carros seminovos em ${cidade}/${uf} com procedência, financiamento fácil e troca. Veja o estoque da ${nome}.`
  )
  const imagem = loja ? imagemCompartilhamento(loja) : undefined

  return {
    // Base de todas as URLs absolutas (canonical, Open Graph) — por loja/domínio.
    metadataBase: new URL(base),
    title: {
      default: `${nome} — Carros seminovos em ${cidade}/${uf}`,
      template: `%s | ${nome}`,
    },
    description: descricao,
    applicationName: nome,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: nome,
      url: base,
      title: `${nome} — Carros seminovos em ${cidade}/${uf}`,
      description: descricao,
      ...(imagem ? { images: [{ url: imagem, alt: nome }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${nome} — Carros seminovos em ${cidade}/${uf}`,
      description: descricao,
      ...(imagem ? { images: [imagem] } : {}),
    },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    // Códigos de verificação colados em Configurações (Google Search Console / Meta).
    verification: {
      ...(loja?.google_site_verification ? { google: loja.google_site_verification } : {}),
      ...(loja?.meta_domain_verification ? { other: { 'facebook-domain-verification': loja.meta_domain_verification } } : {}),
    },
    manifest: '/manifest.webmanifest',
    icons: {
      apple: getTenantLogoUrl(loja),
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: nome,
      startupImage: getTenantStartupImages(loja),
    },
  }
}

export async function generateViewport(): Promise<Viewport> {
  const loja = await getLoja()
  return {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: loja?.cor_primaria ?? '#F5C842',
  }
}

const gaId = process.env.NEXT_PUBLIC_GA_ID

// Texto exatamente como fornecido pelo Google — não reformatar.
const GOOGLE_ADS_INLINE = `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'AW-18541038284');
`

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const loja = await getLoja()

  if (!loja) notFound()

  const corPrimaria = loja?.cor_primaria ?? '#F5C200'
  const corSecundaria = loja?.cor_secundaria ?? '#1C1C1C'

  // x-pathname é gravado pelo src/proxy.ts só nas rotas públicas; sem ele
  // (/admin, /api/pdf) a tag não é renderizada.
  const pathname = (await headers()).get('x-pathname')
  const rotaInterna =
    pathname === '/login' || pathname?.startsWith('/login/') ||
    pathname === '/admin' || pathname?.startsWith('/admin/')
  const mostrarGoogleAds = loja.slug === 'felizardo' && pathname !== null && !rotaInterna

  return (
    <html
      lang="pt-BR"
      className={`${barlow.variable} ${barlowCondensed.variable}`}
      style={
        {
          '--cor-primaria': corPrimaria,
          '--cor-secundaria': corSecundaria,
        } as React.CSSProperties
      }
    >
      {mostrarGoogleAds && (
        <head>
          {/* Google tag (gtag.js) */}
          <script async src="https://www.googletagmanager.com/gtag/js?id=AW-18541038284"></script>
          <script dangerouslySetInnerHTML={{ __html: GOOGLE_ADS_INLINE }} />
        </head>
      )}
      <body>
        {!rotaInterna && (
          <script
            type="application/ld+json"
            // Dados da loja para o Google (empresa local / revenda de veículos).
            dangerouslySetInnerHTML={{
              __html: jsonLd({
                '@context': 'https://schema.org',
                '@type': 'AutoDealer',
                '@id': `${siteUrl(loja)}/#loja`,
                name: loja.nome,
                url: siteUrl(loja),
                image: imagemCompartilhamento(loja),
                logo: getTenantLogoUrl(loja).startsWith('http') ? getTenantLogoUrl(loja) : `${siteUrl(loja)}${getTenantLogoUrl(loja)}`,
                ...(telefoneE164(loja.whatsapp) ? { telephone: telefoneE164(loja.whatsapp) } : {}),
                ...(loja.endereco
                  ? {
                      address: {
                        '@type': 'PostalAddress',
                        streetAddress: loja.endereco,
                        ...(loja.cidade ? { addressLocality: loja.cidade } : {}),
                        ...(loja.estado ? { addressRegion: loja.estado } : {}),
                        ...(loja.cep ? { postalCode: loja.cep } : {}),
                        addressCountry: 'BR',
                      },
                    }
                  : {}),
                ...(loja.horario ? { openingHours: loja.horario } : {}),
                ...(instagramUrl(loja.instagram) ? { sameAs: [instagramUrl(loja.instagram)] } : {}),
              }),
            }}
          />
        )}
        <PwaServiceWorker />
        <LojaProvider loja={loja}>
          <Header />
          {children}
          <Footer />
          <WhatsAppFab />
        </LojaProvider>
      </body>
      {gaId && <GoogleAnalytics gaId={gaId} />}
    </html>
  )
}
