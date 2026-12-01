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

  return (
    <div className="space-y-6">
      <ConfiguracoesClient />
      <div className="max-w-3xl">
        <OpcionaisSection
          lojaId={lojaAtivaId}
          lojaNome={lojaAtiva?.nome ?? ''}
          opcionais={opcionais.filter(o => !o.id.startsWith('padrao-')).map(({ id, nome, ativo }) => ({ id, nome, ativo }))}
        />
      </div>
      <IntegracoesSection
        lojaDominio={lojaDominio ? { id: lojaDominio.id, nome: lojaDominio.nome } : null}
        olxAutorizadoEm={olxAutorizadoEm}
        resultado={olx ?? null}
        motivo={motivo ?? null}
      />
    </div>
  )
}
