import { redirect } from 'next/navigation'
import { exigirPerfilPagina } from '@/lib/sessao'
import { telaInicial } from '@/lib/tela-inicial'
import { adminSupabase } from '@/lib/supabase-server'
import { getLoja } from '@/lib/getLoja'
import type { UsuarioPerfil } from '@/types'
import ConfiguracoesClient from './ConfiguracoesClient'
import IntegracoesSection from './IntegracoesSection'
import OpcionaisSection from './OpcionaisSection'
import { obterLojaAtivaId } from '@/lib/loja-ativa'
import { listarOpcionaisLoja } from '@/lib/opcionais'

export default async function ConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ olx?: string; motivo?: string }>
}) {
  // Sessão validada pelo proxy e perfil lido uma vez por requisição
  // (lib/sessao.ts) — esta página não fala com o Supabase Auth.
  const perfil = await exigirPerfilPagina()

  if (!['admin', 'diretor'].includes(perfil.perfil)) redirect(telaInicial(perfil))

  const { olx, motivo } = await searchParams

  // Integração OLX é da loja do domínio (é para ele que o redirect_uri aponta),
  // não da loja selecionada no painel. Lê só a data — nunca o token.
  const lojaDominio = await getLoja()
  let olxAutorizadoEm: string | null = null
  if (lojaDominio) {
    const { data } = await adminSupabase()
      .from('olx_integracoes')
      .select('autorizado_em')
      .eq('loja_id', lojaDominio.id)
      .maybeSingle()
    olxAutorizadoEm = data?.autorizado_em ?? null
  }

  // Opcionais são da loja ATIVA do painel (seletor), como o resto da tela.
  const lojaAtivaId = await obterLojaAtivaId(perfil)
  const [opcionais, { data: lojaAtiva }] = await Promise.all([
    listarOpcionaisLoja(lojaAtivaId, { incluirInativos: true }),
    adminSupabase().from('lojas').select('nome').eq('id', lojaAtivaId).maybeSingle(),
  ])

  const atalhos = [
    ['cfg-dados', 'Dados da loja'],
    ['cfg-google', 'Google e Meta'],
    ['cfg-ficha', 'Ficha'],
    ['cfg-favicon', 'Favicon'],
    ['cfg-imagens', 'Imagens'],
    ['cfg-galeria', 'Galeria'],
    ['cfg-opcionais', 'Opcionais'],
    ['cfg-integracoes', 'Integrações'],
  ]

  return (
    <div className="p-4 md:p-8 pb-40 md:pb-28 space-y-6 [--barra-baixo:calc(4rem_+_env(safe-area-inset-bottom))] md:[--barra-baixo:0px]">
      <h1 className="font-[family-name:var(--font-barlow-condensed)] text-3xl font-black uppercase text-[#111]">
        Configurações
      </h1>
      {/* Atalhos das seções (Fase E) — ficam no topo ao rolar. */}
      <nav
        aria-label="Seções"
        className="sticky top-0 z-20 -mx-4 md:-mx-8 px-4 md:px-8 py-2 bg-[#F8F8F8]/95 backdrop-blur flex gap-2 overflow-x-auto [scrollbar-width:none]"
      >
        {atalhos.map(([id, rotulo]) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 whitespace-nowrap px-3 py-2 rounded-full border border-[#E5E7EB] bg-white text-xs font-semibold text-[#374151] hover:border-[#F5C842]"
          >
            {rotulo}
          </a>
        ))}
      </nav>
      <ConfiguracoesClient />
      <div id="cfg-opcionais" className="max-w-3xl scroll-mt-20">
        <OpcionaisSection
          lojaId={lojaAtivaId}
          lojaNome={lojaAtiva?.nome ?? ''}
          opcionais={opcionais.filter(o => !o.id.startsWith('padrao-')).map(({ id, nome, ativo }) => ({ id, nome, ativo }))}
        />
      </div>
      <div id="cfg-integracoes" className="scroll-mt-20">
      <IntegracoesSection
        lojaDominio={lojaDominio ? { id: lojaDominio.id, nome: lojaDominio.nome } : null}
        olxAutorizadoEm={olxAutorizadoEm}
        resultado={olx ?? null}
        motivo={motivo ?? null}
      />
      </div>
    </div>
  )
}
