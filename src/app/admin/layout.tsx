import { listarTodasLojas } from '@/lib/getLoja'
import { resolverLojaAtiva } from '@/lib/loja-ativa'
import { exigirPerfilPagina } from '@/lib/sessao'
import { AdminProvider } from '@/contexts/AdminContext'
import type { Loja, UsuarioPerfil } from '@/types'
import AdminSidebar from '@/components/admin/AdminSidebar'
import AdminBottomBar from '@/components/admin/AdminBottomBar'
import TituloPainel from '@/components/admin/TituloPainel'
import type { Metadata } from 'next'

// Painel nunca deve aparecer no Google.
export const metadata: Metadata = { title: { absolute: 'Painel' }, robots: { index: false, follow: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Sessão validada pelo proxy; perfil lido uma vez por requisição
  // (lib/sessao.ts). Sem sessão → /login; desativado → /api/auth/sair;
  // falha de consulta → error.tsx com "Tentar de novo".
  // Perfil e lojas ao mesmo tempo; a lista de lojas vem do cache (tag 'lojas').
  const [perfil, todasLojas]: [UsuarioPerfil, Loja[]] = await Promise.all([exigirPerfilPagina(), listarTodasLojas()])

  // Mesma regra das páginas, actions e PDFs (lib/loja-ativa.ts) — antes o
  // seletor caía em lojas[0] sem cookie e as páginas em perfil.loja_id, e o
  // rótulo mostrava uma loja com os dados da outra.
  const ativa = await resolverLojaAtiva(perfil)
  const idsPermitidos = new Set(ativa.lojasPermitidas.map(l => l.id))
  const lojas: Loja[] = todasLojas.filter(l => idsPermitidos.has(l.id))
  const lojaAtiva: Loja | null = todasLojas.find(l => l.id === ativa.loja?.id) ?? null

  const perfilComLoja: UsuarioPerfil & { loja: Loja | null } = {
    ...perfil,
    loja: lojaAtiva,
  }

  return (
    <AdminProvider value={{ perfil, loja: lojaAtiva, lojas }}>
      <div className="min-h-screen bg-[#F8F8F8] flex">
        <AdminSidebar perfil={perfilComLoja} loja={lojaAtiva} lojas={lojas} />
        <main className="flex-1 min-w-0 overflow-x-clip pb-20 md:pb-0">
          {children}
        </main>
      </div>
      <AdminBottomBar perfil={perfil} loja={lojaAtiva} lojas={lojas} />
      <TituloPainel loja={lojaAtiva?.nome ?? null} />
    </AdminProvider>
  )
}
