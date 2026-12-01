import { Suspense } from 'react'
import { getLoja } from '@/lib/getLoja'
import VeiculoCard from '@/components/veiculo/VeiculoCard'
import VeiculoFiltros from '@/components/veiculo/VeiculoFiltros'
import { Car } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { buscarEstoque, buscarMarcasDisponiveis, POR_PAGINA_ESTOQUE, type FiltrosEstoque, type VeiculoCardDados } from '@/lib/dados-publicos'

export async function generateMetadata() {
  const loja = await getLoja()
  const cidade = loja?.cidade ? `${loja.cidade.charAt(0)}${loja.cidade.slice(1).toLowerCase()}` : 'Patos'
  return {
    title: `Estoque de carros seminovos em ${cidade}/${loja?.estado ?? 'PB'}`,
    description: `Veja todos os carros seminovos disponíveis na ${loja?.nome ?? 'nossa loja'} em ${cidade}: fotos, preço, km e financiamento.`,
    alternates: { canonical: '/estoque' },
  }
}

type SearchParams = FiltrosEstoque & { pagina?: string }

export default async function EstoquePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const loja = await getLoja()
  const paginaPedida = Math.max(1, parseInt(params.pagina ?? '1', 10) || 1)

  // Lista com cache por loja + filtros + página (src/lib/dados-publicos.ts).
  let veiculos: VeiculoCardDados[] = []
  let total = 0
  let marcas: string[] = []
  if (loja) {
    try {
      const [r, m] = await Promise.all([
        buscarEstoque(loja.id, params, paginaPedida),
        buscarMarcasDisponiveis(loja.id).catch(() => []),
      ])
      marcas = m.map(x => x.marca)
      veiculos = r.veiculos
      total = r.total
    } catch (err) {
      console.error('[EstoquePage] erro ao buscar veículos:', err)
    }
  }
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA_ESTOQUE))
  const pagina = Math.min(paginaPedida, totalPaginas)

  // Link de outra página mantendo os filtros.
  const hrefPagina = (n: number) => {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) {
      if (k !== 'pagina' && typeof v === 'string' && v) qs.set(k, v)
    }
    if (n > 1) qs.set('pagina', String(n))
    const s = qs.toString()
    return s ? `/estoque?${s}` : '/estoque'
  }

  // Página além do fim (ex.: link antigo ?pagina=3 depois que o estoque
  // diminuiu): manda para a última página em vez de mostrar "nenhum veículo".
  if (total > 0 && paginaPedida > totalPaginas) redirect(hrefPagina(totalPaginas))

  return (
    <main className="min-h-screen bg-[#F8F8F8]">
      {/* ── Hero compacto ── */}
      <div className="pt-28 pb-8 px-4 bg-white border-b border-[#F0F0F0]">
        <div className="max-w-7xl mx-auto">
          <p
            className="font-[family-name:var(--font-barlow-condensed)] text-xs font-bold uppercase tracking-[0.3em] mb-2"
            style={{ color: 'var(--cor-primaria)' }}
          >
            {loja?.nome?.toUpperCase() ?? 'NOSSO ESTOQUE'}
          </p>
          <h1 className="font-[family-name:var(--font-barlow-condensed)] text-4xl md:text-5xl font-black uppercase text-[#1A1A1A] leading-none">
            NOSSO ESTOQUE
          </h1>
          <div className="w-14 h-[3px] mt-3 mb-3" style={{ backgroundColor: 'var(--cor-primaria)' }} />
          <p className="text-[#888] text-sm">
            {total} {total === 1 ? 'veículo disponível' : 'veículos disponíveis'}
            {totalPaginas > 1 && ` · página ${pagina} de ${totalPaginas}`}
          </p>
        </div>
      </div>

      {/* ── Layout sidebar + grid ── */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-6 md:items-start">
          {/* Sidebar */}
          <aside className="w-full md:w-[240px] shrink-0 md:sticky md:top-[86px]">
            <Suspense>
              <VeiculoFiltros marcas={marcas} />
            </Suspense>
          </aside>

          {/* Grid */}
          <div className="flex-1 min-w-0">
            {veiculos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <Car className="w-16 h-16 mb-4" style={{ color: 'var(--cor-primaria)' }} />
                <p className="text-[#1A1A1A] font-[family-name:var(--font-barlow-condensed)] text-xl font-bold uppercase mb-2">
                  Nenhum veículo encontrado
                </p>
                <p className="text-[#888] text-sm mb-6">
                  Tente ajustar os filtros para ver mais resultados.
                </p>
                <a
                  href="/estoque"
                  className="inline-flex items-center px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest text-[#1A1A1A] hover:brightness-90 transition-all"
                  style={{ backgroundColor: 'var(--cor-primaria)' }}
                >
                  Limpar filtros
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {veiculos.map((v, i) =>
                  loja ? (
                    <VeiculoCard key={v.id} veiculo={v} loja={loja} delay={i * 0.05} />
                  ) : null
                )}
              </div>
            )}

            {totalPaginas > 1 && (
              <nav aria-label="Páginas do estoque" className="flex items-center justify-center gap-2 mt-10 flex-wrap">
                {pagina > 1 && (
                  <Link
                    href={hrefPagina(pagina - 1)}
                    className="min-h-[44px] px-4 inline-flex items-center rounded-lg border border-[#E0E0E0] bg-white text-xs font-bold uppercase tracking-widest text-[#1A1A1A] hover:border-[#BBB]"
                  >
                    ← Anterior
                  </Link>
                )}
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                  <Link
                    key={n}
                    href={hrefPagina(n)}
                    aria-current={n === pagina ? 'page' : undefined}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-sm font-bold border"
                    style={
                      n === pagina
                        ? { backgroundColor: 'var(--cor-primaria)', borderColor: 'var(--cor-primaria)', color: '#1A1A1A' }
                        : { backgroundColor: 'white', borderColor: '#E0E0E0', color: '#1A1A1A' }
                    }
                  >
                    {n}
                  </Link>
                ))}
                {pagina < totalPaginas && (
                  <Link
                    href={hrefPagina(pagina + 1)}
                    className="min-h-[44px] px-4 inline-flex items-center rounded-lg border border-[#E0E0E0] bg-white text-xs font-bold uppercase tracking-widest text-[#1A1A1A] hover:border-[#BBB]"
                  >
                    Próxima →
                  </Link>
                )}
              </nav>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
