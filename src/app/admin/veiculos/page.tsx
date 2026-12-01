import { redirect } from 'next/navigation'
import { exigirPerfilPagina } from '@/lib/sessao'
import Link from 'next/link'
import ImagemMiniatura from '@/components/ui/ImagemMiniatura'
import { adminSupabase } from '@/lib/supabase-server'
import { obterLojaAtivaId } from '@/lib/loja-ativa'
import { formatarPreco, formatarKm } from '@/lib/utils'
import { NOME_CANAL, pendenciasLojaOlx, pendenciasPublicacao } from '@/lib/publicacao'
import { filtroOrIlike } from '@/lib/filtro-busca'
import { caminhoVeiculo, siteUrl } from '@/lib/seo'
import { ArrowLeftRight, Printer } from 'lucide-react'
import type { Veiculo, UsuarioPerfil } from '@/types'
import MarcaVendidoButton from '@/components/admin/MarcaVendidoButton'
import VeiculosBuscaClient from './VeiculosBuscaClient'

interface SearchParams {
  pagina?: string
  status?: string
  q?: string
  rascunho?: string
  pendencias?: string
}

export default async function VeiculosAdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  // Sessão validada pelo proxy e perfil lido uma vez por requisição
  // (lib/sessao.ts) — esta página não fala com o Supabase Auth.
  const perfil = await exigirPerfilPagina()

  const lojaId = await obterLojaAtivaId(perfil)
  const ehSocio = perfil.perfil === 'socio'

  const admin = adminSupabase()

  // Paginação no servidor (Fase 2 parte B).
  //   1. Consulta LEVE de todos os veículos da loja (só as colunas usadas nas
  //      contagens e nas pendências de publicação) — sem a foto em tamanho
  //      cheio na tela e sem descrição/opcionais.
  //   2. Filtra status/pendências e pega só os 25 da página.
  //   3. Busca completa só desses 25.
  // Sem filtro de status, os VENDIDOS ficam ocultos (aparecem em "Vendido" ou
  // em "Todos").
  const COLUNAS_LEVES =
    'id, status, rascunho, publicar_olx, publicar_marketplace, fotos, preco, cor, placa, chassi, condicao, olx_versao_id'

  let qLeve = admin
    .from('veiculos')
    .select(COLUNAS_LEVES)
    .eq('loja_id', lojaId)
    .eq('excluido', false)
    .order('created_at', { ascending: false })
  // Sócio só vê veículos de propriedade dividida (Felizardo) — filtro na query, não só na UI.
  if (ehSocio) qLeve = qLeve.eq('proprietario_tipo', 'dividido')
  if (params.rascunho) qLeve = qLeve.eq('rascunho', true)
  // Texto livre dentro de .or(): vírgula/parênteses/% escapados (lib/filtro-busca).
  const filtroBusca = filtroOrIlike(['marca', 'modelo', 'placa'], params.q)
  if (filtroBusca) qLeve = qLeve.or(filtroBusca)

  const [{ data: leves }, { data: lojaData }] = await Promise.all([
    qLeve,
    admin.from('lojas').select('cep, whatsapp, dominio').eq('id', lojaId).maybeSingle(),
  ])
  type Leve = Pick<Veiculo, 'id' | 'status' | 'rascunho' | 'publicar_olx' | 'publicar_marketplace' | 'fotos' | 'preco' | 'cor' | 'placa' | 'chassi' | 'condicao'> & { olx_versao_id?: string | null }
  const todosLeves = (leves ?? []) as unknown as Leve[]

  const contagem: Record<string, number> = { disponivel: 0, reservado: 0, vendido: 0, manutencao: 0 }
  for (const v of todosLeves) contagem[v.status] = (contagem[v.status] ?? 0) + 1
  const contagemEmEstoque = todosLeves.length - (contagem.vendido ?? 0)

  // Pendências de publicação (OLX/Marketplace), calculadas sem query extra.
  const pendenciasPorVeiculo = new Map(todosLeves.map(v => [v.id, pendenciasPublicacao(v)]))
  const comPendencia = todosLeves.filter(v => (pendenciasPorVeiculo.get(v.id) ?? []).length > 0)

  const statusFiltro = params.status ?? ''
  const filtrados = (params.pendencias ? comPendencia : todosLeves).filter(v =>
    statusFiltro === 'todos' ? true : statusFiltro ? v.status === statusFiltro : v.status !== 'vendido'
  )

  const POR_PAGINA = 25
  const total = filtrados.length
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const pagina = Math.min(Math.max(1, parseInt(params.pagina ?? '1', 10) || 1), totalPaginas)
  const idsPagina = filtrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map(v => v.id)

  // Página de veículos e marcas de transferência ao mesmo tempo.
  let veiculos: Veiculo[] = []
  const transferidos = new Set<string>()
  if (idsPagina.length > 0) {
    const [{ data }, { data: transf }] = await Promise.all([
      admin.from('veiculos').select('*').in('id', idsPagina).order('created_at', { ascending: false }),
      admin.from('veiculo_transferencias').select('veiculo_id').in('veiculo_id', idsPagina),
    ])
    veiculos = (data ?? []) as Veiculo[]
    // Veículos que já passaram por transferência entre lojas (ícone na lista).
    for (const t of (transf ?? []) as { veiculo_id: string }[]) transferidos.add(t.veiculo_id)
  }

  // "Ver site" abre no domínio da loja do veículo (antes usava o domínio em
  // que o painel estava aberto e dava "Veículo não encontrado" na outra loja).
  const siteDaLoja = siteUrl(lojaData as { dominio: string } | null)

  const pendenciasLoja =
    lojaData && todosLeves.some(v => v.publicar_olx && v.status !== 'vendido')
      ? pendenciasLojaOlx(lojaData)
      : []

  // Link mantendo filtros (busca, status, rascunho, pendências).
  const hrefCom = (mudar: Partial<Record<'status' | 'rascunho' | 'pendencias' | 'pagina', string | null>>) => {
    const atual: Record<string, string | undefined> = {
      status: params.status, q: params.q, rascunho: params.rascunho, pendencias: params.pendencias,
    }
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...atual, ...mudar })) if (v) p.set(k, v)
    const qs = p.toString()
    return `/admin/veiculos${qs ? `?${qs}` : ''}`
  }

  const statusBadge: Record<string, string> = {
    disponivel: 'bg-green-50 text-green-700 border-green-200',
    reservado: 'bg-amber-50 text-amber-700 border-amber-200',
    vendido: 'bg-red-50 text-red-700 border-red-200',
    manutencao: 'bg-gray-100 text-gray-600 border-gray-200',
  }

  const statusOptions = [
    { value: '', label: 'Em estoque', qtd: contagemEmEstoque },
    { value: 'disponivel', label: 'Disponível', qtd: contagem.disponivel ?? 0 },
    { value: 'reservado', label: 'Reservado', qtd: contagem.reservado ?? 0 },
    { value: 'manutencao', label: 'Manutenção', qtd: contagem.manutencao ?? 0 },
    { value: 'vendido', label: 'Vendido', qtd: contagem.vendido ?? 0 },
    { value: 'todos', label: 'Todos', qtd: todosLeves.length },
  ]
  const statusLabel: Record<string, string> = {
    disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido', manutencao: 'Manutenção',
  }

  return (
    <div className="p-4 md:p-8 pb-24 md:pb-8">
      <div className="flex items-center justify-between gap-3 mb-6 md:mb-8">
        <div>
          <h1 className="font-[family-name:var(--font-barlow-condensed)] text-3xl font-black uppercase text-[#111]">
            Veículos
          </h1>
          <p className="text-[#6B7280] text-sm mt-1">
            {total} veículo(s){totalPaginas > 1 && ` · página ${pagina} de ${totalPaginas}`}
          </p>
        </div>
        <Link
          href="/admin/veiculos/novo"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all hover:brightness-90"
          style={{ backgroundColor: 'var(--cor-primaria)', color: '#111' }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="sm:hidden">Novo</span>
          <span className="hidden sm:inline">Novo Veículo</span>
        </Link>
      </div>

      <VeiculosBuscaClient valorInicial={params.q ?? ''} status={params.status ?? ''} />

      <div className="flex gap-2 mb-3 overflow-x-auto md:flex-wrap -mx-4 px-4 md:mx-0 md:px-0 pb-1 [scrollbar-width:none]">
        {statusOptions.map(opt => (
          <a
            key={opt.value || 'estoque'}
            href={hrefCom({ status: opt.value || null, pagina: null })}
            className={`shrink-0 whitespace-nowrap px-3 py-2 md:py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              statusFiltro === opt.value
                ? 'border-[var(--cor-primaria)] text-[var(--cor-primaria)] bg-white'
                : 'border-[#E5E5E5] text-[#6B7280] hover:border-[#D0D0D0] hover:text-[#374151] bg-white'
            }`}
          >
            {opt.label} <span className="opacity-70">({opt.qtd})</span>
          </a>
        ))}
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        <a
          href={hrefCom({ rascunho: params.rascunho ? null : '1', pagina: null })}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
            params.rascunho
              ? 'border-amber-400 text-amber-700 bg-amber-50'
              : 'border-[#E5E5E5] text-[#6B7280] hover:border-[#D0D0D0] hover:text-[#374151] bg-white'
          }`}
        >
          📝 Só rascunhos
        </a>
        {(comPendencia.length > 0 || params.pendencias) && (
          <a
            href={hrefCom({ pendencias: params.pendencias ? null : '1', pagina: null })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              params.pendencias
                ? 'border-red-300 text-red-700 bg-red-50'
                : 'border-[#E5E5E5] text-[#6B7280] hover:border-[#D0D0D0] hover:text-[#374151] bg-white'
            }`}
          >
            ⚠️ Pendências de publicação ({comPendencia.length})
          </a>
        )}
      </div>

      {pendenciasLoja.length > 0 && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          <p className="font-semibold">A OLX vai recusar os anúncios desta loja enquanto faltar:</p>
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            {pendenciasLoja.map(item => <li key={item}>{item}</li>)}
          </ul>
        </div>
      )}

      <div className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden shadow-sm">
        {veiculos.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-[#9CA3AF] text-sm">Nenhum veículo encontrado.</p>
            <Link
              href="/admin/veiculos/novo"
              className="mt-3 inline-flex text-sm underline underline-offset-2 transition-opacity hover:opacity-70"
              style={{ color: 'var(--cor-primaria)' }}
            >
              Cadastrar primeiro veículo
            </Link>
          </div>
        ) : (
          <>
          {/* Celular (Fase E): um card por veículo, com as ações à mão. */}
          <ul className="md:hidden divide-y divide-[#F0F0F0]">
            {veiculos.map(v => {
              const pend = pendenciasPorVeiculo.get(v.id) ?? []
              return (
                <li key={v.id} className="p-3">
                  <Link href={`/admin/veiculos/${v.id}`} className="flex gap-3">
                    <div className="w-24 h-[72px] rounded-lg overflow-hidden bg-[#F5F5F5] shrink-0">
                      {v.fotos?.[0] ? (
                        <ImagemMiniatura src={v.fotos[0]} alt={`${v.marca} ${v.modelo}`} width={96} height={72} className="object-cover w-full h-full" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-[#9CA3AF]">sem foto</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[#111] font-semibold text-sm leading-tight flex items-center gap-1.5 flex-wrap">
                        <span className="truncate">{v.marca} {v.modelo}</span>
                        {transferidos.has(v.id) && (
                          <ArrowLeftRight className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" aria-label="Já foi transferido entre lojas" />
                        )}
                      </p>
                      <p className="text-[#6B7280] text-xs mt-0.5">
                        {v.ano} · {v.cambio} · {formatarKm(v.km)}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-[#111] font-bold text-sm">{formatarPreco(v.preco)}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusBadge[v.status]}`}>
                          {statusLabel[v.status] ?? v.status}
                        </span>
                        {v.rascunho && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full border border-amber-300 bg-amber-50 text-amber-700 font-semibold">
                            RASCUNHO
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                  {pend.map(p => (
                    <details key={p.canal} className="mt-2 text-xs">
                      <summary className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-full border border-red-200 bg-red-50 text-red-700 font-semibold">
                        ⚠ {NOME_CANAL[p.canal]}: {p.itens.length} pendência{p.itens.length > 1 ? 's' : ''}
                      </summary>
                      <ul className="list-disc pl-5 mt-1 text-red-700 space-y-0.5">
                        {p.itens.map(item => <li key={item}>{item}</li>)}
                      </ul>
                    </details>
                  ))}
                  <div className="flex gap-2 mt-3">
                    <Link
                      href={`/admin/veiculos/${v.id}`}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[#E5E5E5] bg-white text-xs font-medium text-[#374151]"
                    >
                      Editar
                    </Link>
                    <a
                      href={`/api/pdf/ficha/${v.id}?imprimir=1`}
                      target="_blank"
                      rel="noopener"
                      aria-label={`Imprimir ficha de ${v.marca} ${v.modelo}`}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1 rounded-lg border border-[#E5E5E5] bg-white text-xs font-medium text-[#374151]"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" /> Ficha
                    </a>
                    {!v.rascunho && (
                      <a
                        href={`${siteDaLoja}${caminhoVeiculo(v)}`}
                        target="_blank"
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[#E5E5E5] bg-white text-xs font-medium text-[#374151]"
                      >
                        Ver site
                      </a>
                    )}
                    {v.status !== 'vendido' && !ehSocio && (
                      <Link
                        href={`/admin/vendas/nova?veiculo_id=${v.id}`}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#F5C842] text-[#111827] text-xs font-bold"
                      >
                        Vender
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E5E5] bg-[#F8F8F8]">
                  <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium text-xs uppercase tracking-wider">Veículo</th>
                  <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium text-xs uppercase tracking-wider hidden md:table-cell">KM</th>
                  <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium text-xs uppercase tracking-wider">Preço</th>
                  <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium text-xs uppercase tracking-wider hidden sm:table-cell">Status</th>
                  <th className="text-right px-4 py-3 text-[#9CA3AF] font-medium text-xs uppercase tracking-wider">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0F0]">
                {veiculos.map(v => (
                  <tr key={v.id} className="hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-10 rounded-md overflow-hidden bg-[#F5F5F5] shrink-0">
                          {v.fotos?.[0] ? (
                            <ImagemMiniatura src={v.fotos[0]} alt={`${v.marca} ${v.modelo}`} width={56} height={40} className="object-cover w-full h-full" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <svg className="w-5 h-5 text-[#D0D0D0]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-[#111] font-medium flex items-center gap-1.5">
                            {v.marca} {v.modelo}
                            {transferidos.has(v.id) && (
                              <span title="Já foi transferido entre lojas — veja o histórico na edição" aria-label="Já foi transferido entre lojas">
                                <ArrowLeftRight className="w-3.5 h-3.5 text-[#9CA3AF]" aria-hidden="true" />
                              </span>
                            )}
                            {v.rascunho && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-amber-300 bg-amber-50 text-amber-700 font-semibold tracking-wide">
                                RASCUNHO
                              </span>
                            )}
                          </p>
                          <p className="text-[#9CA3AF] text-xs">{v.ano} · {v.cambio}</p>
                          {(pendenciasPorVeiculo.get(v.id) ?? []).map(p => (
                            // <details> nativo: lista abre/fecha sem JS no Server Component.
                            <details key={p.canal} className="mt-1 text-xs">
                              <summary className="cursor-pointer inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border border-red-200 bg-red-50 text-red-700 font-semibold">
                                ⚠ {NOME_CANAL[p.canal]}: {p.itens.length} pendência{p.itens.length > 1 ? 's' : ''}
                              </summary>
                              <ul className="list-disc pl-5 mt-1 text-red-700 space-y-0.5">
                                {p.itens.map(item => <li key={item}>{item}</li>)}
                              </ul>
                            </details>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#6B7280] hidden md:table-cell">{formatarKm(v.km)}</td>
                    <td className="px-4 py-3 text-[#111] font-medium">{formatarPreco(v.preco)}</td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${statusBadge[v.status]}`}>
                        {statusLabel[v.status] ?? v.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/veiculos/${v.id}`}
                          className="inline-flex items-center justify-center min-h-[44px] px-3 text-xs text-[#6B7280] hover:text-[#111] rounded-md border border-[#E5E5E5] hover:border-[#D0D0D0] transition-colors bg-white"
                        >
                          Editar
                        </Link>
                        <a
                          href={`/api/pdf/ficha/${v.id}?imprimir=1`}
                          target="_blank"
                          rel="noopener"
                          title="Imprimir ficha"
                          aria-label={`Imprimir ficha de ${v.marca} ${v.modelo}`}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 text-xs text-[#6B7280] hover:text-[#111] rounded-md border border-[#E5E5E5] hover:border-[#D0D0D0] transition-colors bg-white"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="hidden lg:inline">Ficha</span>
                        </a>
                        {/* Rascunho nunca aparece no site público — link "Ver" seria um 404 */}
                        {!v.rascunho && (
                          <a
                            href={`${siteDaLoja}${caminhoVeiculo(v)}`}
                            target="_blank"
                            className="inline-flex items-center justify-center min-h-[44px] px-3 text-xs text-[#6B7280] hover:text-[#111] rounded-md border border-[#E5E5E5] hover:border-[#D0D0D0] transition-colors bg-white"
                          >
                            Ver
                          </a>
                        )}
                        {/* Sócio não acessa /admin/vendas (bloqueado no proxy) — esconde o atalho */}
                        {v.status !== 'vendido' && !ehSocio && (
                          <MarcaVendidoButton veiculoId={v.id} />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
      {totalPaginas > 1 && (
        <nav aria-label="Páginas" className="flex items-center justify-center gap-2 mt-6 flex-wrap">
          {pagina > 1 && (
            <Link href={hrefCom({ pagina: String(pagina - 1) })} className="min-h-[44px] px-4 inline-flex items-center rounded-lg border border-[#E5E5E5] bg-white text-sm text-[#374151]">
              ← Anterior
            </Link>
          )}
          <span className="text-sm text-[#6B7280] px-2">Página {pagina} de {totalPaginas}</span>
          {pagina < totalPaginas && (
            <Link href={hrefCom({ pagina: String(pagina + 1) })} className="min-h-[44px] px-4 inline-flex items-center rounded-lg border border-[#E5E5E5] bg-white text-sm text-[#374151]">
              Próxima →
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
