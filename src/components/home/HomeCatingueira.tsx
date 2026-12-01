import Link from 'next/link'
import { Award, CheckCircle, CreditCard, Handshake, MapPin, Clock } from 'lucide-react'
import HomeEstoqueGrid from '@/components/home/HomeEstoqueGrid'
import { comoChegarUrl, instagramUrl } from '@/lib/seo'
import AnimatedSection from '@/components/ui/AnimatedSection'
import WaIcon from '@/components/ui/WaIcon'
import LandingImage from '@/components/ui/LandingImage'
import ImagemMiniatura from '@/components/ui/ImagemMiniatura'
import { getHeroImage, getSecaoImage, getGaleriaImages } from '@/lib/landing-images'
import type { Loja } from '@/types'
import type { VeiculoCardDados } from '@/lib/dados-publicos'

interface Props {
  loja: Loja
  destaques: VeiculoCardDados[]
  waHref: string
  waDisplay: string
  sobreTexto: string
}

const NUMS = [
  { valor: '30+', label: 'Anos' },
  { valor: '500+', label: 'Clientes' },
  { valor: '100%', label: 'Procedência' },
  { valor: '5★', label: 'Avaliação' },
]

const HERO_STATS = [
  { valor: '30+', label: 'Anos de história' },
  { valor: '500+', label: 'Clientes satisfeitos' },
  { valor: '100%', label: 'Procedência garantida' },
]

const DIFERENCIAIS = [
  {
    icon: Award,
    titulo: 'Ampla Seleção',
    desc: 'Diversas marcas e modelos seminovos cuidadosamente selecionados para todos os perfis e bolsos.',
  },
  {
    icon: CheckCircle,
    titulo: 'Veículos Revisados',
    desc: 'Todos os veículos passam por avaliação técnica completa antes de entrar no nosso estoque.',
  },
  {
    icon: CreditCard,
    titulo: 'Financiamento Fácil',
    desc: 'Trabalhamos com os principais bancos do mercado. Aprovação rápida e condições especiais.',
  },
  {
    icon: Handshake,
    titulo: 'Condições Especiais',
    desc: 'Condições que fazem diferença no seu bolso. Venha negociar pessoalmente com nossa equipe.',
  },
]

export default function HomeCatingueira({ loja, destaques, waHref, waDisplay }: Props) {
  const igHref = instagramUrl(loja.instagram)
  const mapaHref = comoChegarUrl(loja)
  const endereco = loja?.endereco ?? 'BR 230, KM 334 — São Sebastião, Patos - PB'
  const horarioLinhas = (loja?.horario ?? 'Seg a Sex: 8h às 18h | Sáb: 8h às 13h').split(' | ')
  const galeria = getGaleriaImages(loja)

  return (
    <div className="pt-[70px]" style={{ backgroundColor: '#0A0A0A' }}>

      {/* ══════════════════════════════════════
          HERO — fullscreen escuro com imagem
      ══════════════════════════════════════ */}
      <section
        className="relative overflow-hidden flex items-center"
        style={{ minHeight: 'calc(100svh - 70px)' }}
      >
        {/* Borda esquerda amarela */}
        <div className="absolute left-0 top-0 h-full w-[3px] z-20" style={{ backgroundColor: '#F5C200' }} />

        {/* Imagem de fundo — primeira coisa visível na home, então priority (sem lazy) */}
        <LandingImage
          src={getHeroImage(loja)}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover z-0"
        />

        {/* Overlay */}
        <div
          className="absolute inset-0 z-[1]"
          style={{
            background: 'linear-gradient(135deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.2) 100%)',
          }}
        />

        {/* Conteúdo principal */}
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 w-full py-12 sm:py-20">
          <AnimatedSection className="max-w-2xl">
            <p
              className="font-[family-name:var(--font-barlow-condensed)] text-xs font-bold uppercase mb-6"
              style={{ color: '#F5C200', letterSpacing: '0.4em' }}
            >
              PATOS · PARAÍBA
            </p>

            <h1
              className="font-[family-name:var(--font-barlow-condensed)] font-black italic uppercase leading-none mb-6"
              style={{ fontSize: 'clamp(2.5rem, 10vw, 9rem)' }}
            >
              <span className="block text-white">HÁ 30 ANOS</span>
              <span className="block text-white">REALIZANDO</span>
              <span className="block" style={{ color: '#F5C200' }}>SONHOS</span>
            </h1>

            <p className="text-[#999] font-light text-base md:text-lg max-w-md mb-10">
              A revenda multimarcas de confiança do sertão da Paraíba. Veículos seminovos selecionados com procedência e qualidade comprovada.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <Link
                href="/estoque"
                className="inline-flex items-center justify-center px-8 py-4 font-black text-sm uppercase tracking-wider transition-all hover:brightness-95 active:brightness-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-white"
                style={{ backgroundColor: '#F5C200', color: '#0A0A0A' }}
              >
                VER ESTOQUE →
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 text-white font-black text-sm uppercase tracking-wider active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white bg-[#25D366] hover:brightness-95"
              >
                <WaIcon size={16} />
                WHATSAPP
              </a>
              {igHref && (
                <a href={igHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-6 py-4 text-white font-black text-sm uppercase tracking-wider active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white border border-white hover:bg-white/10">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
                  INSTAGRAM
                </a>
              )}
              <a href={mapaHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-6 py-4 text-white font-black text-sm uppercase tracking-wider active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white border border-white hover:bg-white/10">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
                COMO CHEGAR
              </a>
            </div>
          </AnimatedSection>
        </div>

        {/* Card de stats — canto inferior direito (oculto no mobile para não sobrepor conteúdo) */}
        <div className="hidden sm:block absolute bottom-8 right-6 lg:right-10 z-10">
          <AnimatedSection delay={0.3}>
            <div
              className="backdrop-blur-md border border-white/10 p-6 min-w-[220px]"
              style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
            >
              {HERO_STATS.map(({ valor, label }, i) => (
                <div
                  key={label}
                  className={`flex items-center gap-4 ${i < HERO_STATS.length - 1 ? 'pb-4 mb-4 border-b border-white/10' : ''}`}
                >
                  <span
                    className="font-[family-name:var(--font-barlow-condensed)] text-3xl font-black text-white leading-none"
                  >
                    {valor}
                  </span>
                  <span className="text-white/60 text-xs uppercase tracking-wider">{label}</span>
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════
          NÚMEROS — fundo amarelo
      ══════════════════════════════════════ */}
      <section style={{ backgroundColor: '#F5C200' }}>
        <div className="max-w-7xl mx-auto px-5">
          <div className="grid grid-cols-2 md:grid-cols-4">
            {NUMS.map(({ valor, label }, i) => (
              <div
                key={label}
                className="flex flex-col items-center justify-center py-8 px-4"
                style={{ borderRight: i < NUMS.length - 1 ? '1px solid rgba(0,0,0,0.1)' : 'none' }}
              >
                <span
                  className="font-[family-name:var(--font-barlow-condensed)] font-black italic leading-none text-black"
                  style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)' }}
                >
                  {valor}
                </span>
                <span className="text-black/60 text-xs font-bold uppercase tracking-widest mt-1">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          ESTOQUE — fundo #111111
      ══════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-5" style={{ backgroundColor: '#111111' }}>
        <div className="max-w-7xl mx-auto">
          <AnimatedSection className="mb-12">
            <h2
              className="font-[family-name:var(--font-barlow-condensed)] font-black italic uppercase text-white leading-none mb-4"
              style={{ fontSize: 'clamp(3rem, 8vw, 7rem)' }}
            >
              NOSSO ESTOQUE
            </h2>
            <div className="w-16 h-[3px] mb-5" style={{ backgroundColor: '#F5C200' }} />
            <p className="text-[#666] text-base max-w-xl">
              Veículos seminovos selecionados com procedência garantida e qualidade comprovada.
            </p>
          </AnimatedSection>

          {destaques.length > 0 ? (
            <HomeEstoqueGrid veiculos={destaques} loja={loja} tema="escuro" />
          ) : (
            <AnimatedSection>
              <div className="flex flex-col items-center justify-center py-20 border border-white/10">
                <p className="font-[family-name:var(--font-barlow-condensed)] text-3xl font-black italic uppercase text-white/20 mb-2">
                  EM BREVE
                </p>
                <p className="text-[#555] text-sm">Novos veículos chegando ao estoque.</p>
              </div>
            </AnimatedSection>
          )}

          <AnimatedSection className="mt-10 text-center">
            <Link
              href="/estoque"
              className="inline-flex items-center gap-2 px-8 py-4 border font-black text-sm uppercase tracking-wider hover:bg-[#F5C200] hover:text-black hover:border-[#F5C200] active:bg-[#F5C200] active:text-black active:border-[#F5C200] active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-[#F5C200]"
              style={{ borderColor: '#F5C200', color: '#F5C200' }}
            >
              VER TODO O ESTOQUE →
            </Link>
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════
          SPLIT — VISITE NOSSA LOJA
      ══════════════════════════════════════ */}
      <section style={{ backgroundColor: '#0A0A0A' }}>
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2">
          {/* Imagem esquerda — fullheight */}
          <div className="relative overflow-hidden" style={{ minHeight: '520px' }}>
            <LandingImage
              src={getSecaoImage(loja, 'interior')}
              alt="Interior da loja Catingueira Multimarcas"
              fill
              loading="lazy"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          {/* Direita — conteúdo */}
          <div className="flex flex-col justify-center px-8 lg:px-12 py-16" style={{ backgroundColor: '#111111' }}>
            <AnimatedSection>
              <p
                className="font-[family-name:var(--font-barlow-condensed)] text-xs font-bold uppercase mb-4"
                style={{ color: '#F5C200', letterSpacing: '0.4em' }}
              >
                VENHA NOS VISITAR
              </p>
              <h2
                className="font-[family-name:var(--font-barlow-condensed)] font-black italic uppercase text-white leading-none mb-8"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}
              >
                ESTAMOS<br />ESPERANDO<br />VOCÊ
              </h2>
              <div className="space-y-5 mb-10">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: '#F5C200' }} />
                  <p className="text-[#999] text-sm leading-relaxed">{endereco}</p>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 shrink-0 mt-0.5" style={{ color: '#F5C200' }} />
                  <div>
                    {horarioLinhas.map((linha: string, i: number) => (
                      <p key={i} className="text-[#999] text-sm">{linha}</p>
                    ))}
                    <p className="text-[#555] text-xs mt-1">Dom: Fechado</p>
                  </div>
                </div>
              </div>
              <Link
                href="/localizacao"
                className="inline-flex items-center gap-2 px-6 py-3.5 font-black text-sm uppercase tracking-wider hover:brightness-95 active:brightness-90 active:scale-[0.97] transition-all self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-white"
                style={{ backgroundColor: '#F5C200', color: '#0A0A0A' }}
              >
                COMO CHEGAR →
              </Link>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          DIFERENCIAIS — fundo amarelo
      ══════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-5" style={{ backgroundColor: '#F5C200' }}>
        <div className="max-w-7xl mx-auto">
          <AnimatedSection className="mb-12">
            <h2
              className="font-[family-name:var(--font-barlow-condensed)] font-black italic uppercase text-black leading-none"
              style={{ fontSize: 'clamp(2.5rem, 6vw, 6rem)' }}
            >
              POR QUE COMPRAR AQUI?
            </h2>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {DIFERENCIAIS.map(({ icon: Icon, titulo, desc }, i) => (
              <AnimatedSection key={titulo} delay={i * 0.08}>
                <div
                  className="h-full flex gap-5 p-6"
                  style={{ backgroundColor: '#111111', borderLeft: '4px solid #F5C200' }}
                >
                  <div className="shrink-0">
                    <div
                      className="w-11 h-11 rounded flex items-center justify-center"
                      style={{ backgroundColor: 'rgba(245,194,0,0.12)' }}
                    >
                      <Icon className="w-5 h-5" style={{ color: '#F5C200' }} />
                    </div>
                  </div>
                  <div>
                    <h3
                      className="font-[family-name:var(--font-barlow-condensed)] text-lg font-black italic uppercase text-white mb-1.5"
                    >
                      {titulo}
                    </h3>
                    <p className="text-[#777] text-sm leading-relaxed">{desc}</p>
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          FACHADA — imagem fullwidth com overlay
      ══════════════════════════════════════ */}
      <section className="relative overflow-hidden" style={{ height: '500px' }}>
        <LandingImage
          src={getSecaoImage(loja, 'fachada')}
          alt="Fachada Catingueira Multimarcas"
          fill
          loading="lazy"
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5" style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}>
          <h2
            className="font-[family-name:var(--font-barlow-condensed)] font-black italic uppercase text-white leading-none mb-4"
            style={{ fontSize: 'clamp(2rem, 6vw, 6rem)' }}
          >
            {loja.nome.toUpperCase()}
          </h2>
          <p className="text-white/50 text-sm uppercase tracking-[0.3em]">{endereco}</p>
        </div>
      </section>

      {/* ══════════════════════════════════════
          GALERIA — faixa horizontal (some se vazia)
      ══════════════════════════════════════ */}
      {galeria.length > 0 && (
        <section className="py-16 md:py-20" style={{ backgroundColor: '#111111' }}>
          <div className="max-w-7xl mx-auto px-5 mb-8">
            <AnimatedSection>
              <p
                className="font-[family-name:var(--font-barlow-condensed)] text-xs font-bold uppercase mb-3"
                style={{ color: '#F5C200', letterSpacing: '0.4em' }}
              >
                CONHEÇA A LOJA
              </p>
              <h2
                className="font-[family-name:var(--font-barlow-condensed)] font-black italic uppercase text-white leading-none mb-4"
                style={{ fontSize: 'clamp(2rem, 5vw, 4rem)' }}
              >
                POR DENTRO DA LOJA
              </h2>
              <p className="text-[#666] text-base max-w-xl">
                Showroom, fachada e a equipe que cuida de cada detalhe do seu próximo carro.
              </p>
            </AnimatedSection>
          </div>
          <div className="flex gap-4 overflow-x-auto px-5 pb-2 snap-x snap-mandatory">
            {galeria.map(url => (
              <div
                key={url}
                className="relative shrink-0 w-[260px] sm:w-[320px] aspect-[4/3] rounded-lg overflow-hidden snap-start"
              >
                {/* Galeria pequena (260–320px): miniatura, cai para a original se faltar. */}
                <ImagemMiniatura
                  src={url}
                  alt=""
                  fill
                  loading="lazy"
                  sizes="320px"
                  className="object-cover"
                />
              </div>
            ))}
            <div className="shrink-0 w-1" aria-hidden />
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════
          CTA FINAL — fundo amarelo
      ══════════════════════════════════════ */}
      <section className="py-16 md:py-28 px-5" style={{ backgroundColor: '#F5C200' }}>
        <AnimatedSection className="max-w-3xl mx-auto text-center">
          <h2
            className="font-[family-name:var(--font-barlow-condensed)] font-black italic uppercase text-black leading-none mb-5"
            style={{ fontSize: 'clamp(2.5rem, 7vw, 7rem)' }}
          >
            PRONTO PARA<br />REALIZAR SEU<br />SONHO?
          </h2>
          <p className="text-black/60 text-base md:text-lg mb-10 max-w-md mx-auto">
            Fale agora com nossa equipe. Atendimento rápido, transparente e sem enrolação.
          </p>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-8 py-4 bg-black text-white font-black text-sm uppercase tracking-wider hover:bg-[#1A1A1A] active:bg-[#0A0A0A] active:scale-[0.97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-black"
          >
            <WaIcon size={18} />
            FALAR AGORA — {waDisplay}
          </a>
        </AnimatedSection>
      </section>
    </div>
  )
}
