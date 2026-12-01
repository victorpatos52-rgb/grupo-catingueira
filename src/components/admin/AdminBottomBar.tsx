'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { setLojaAtiva } from '@/app/actions'
import { siteUrl } from '@/lib/seo'
import type { Loja, UsuarioPerfil } from '@/types'

// ── Icons ─────────────────────────────────────────────────────────────────────

function IcoDashboard() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IcoCar() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 17H3v-4l2.5-5h11L19 13v4h-2m-10 0a2 2 0 104 0 2 2 0 00-4 0zm8 0a2 2 0 104 0 2 2 0 00-4 0z" />
    </svg>
  )
}

function IcoCRM() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function IcoVendas() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
    </svg>
  )
}

function IcoFinanceiro() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  )
}

function IcoUsuarios() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function IcoConfig() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function IcoMais() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

// ── Configuração dos itens ────────────────────────────────────────────────────

const ALL_ITEMS = [
  { href: '/admin/dashboard',  label: 'Dashboard',  modulo: 'dashboard',  Icon: IcoDashboard },
  { href: '/admin/veiculos',   label: 'Veículos',   modulo: 'veiculos',   Icon: IcoCar },
  { href: '/admin/crm',        label: 'CRM',        modulo: 'crm',        Icon: IcoCRM },
  { href: '/admin/vendas',     label: 'Vendas',     modulo: 'vendas',     Icon: IcoVendas },
  { href: '/admin/financeiro', label: 'Financeiro', modulo: 'financeiro', Icon: IcoFinanceiro },
  { href: '/admin/usuarios',   label: 'Usuários',   modulo: 'usuarios',   Icon: IcoUsuarios },
  { href: '/admin/configuracoes', label: 'Config.', modulo: 'configuracoes', Icon: IcoConfig },
]

function canSee(modulo: string, perfil: UsuarioPerfil): boolean {
  // Dashboard é exclusivo do perfil admin (mesma regra já aplicada na sidebar
  // de desktop — esta barra mobile não tinha essa restrição ainda).
  if (modulo === 'dashboard') return perfil.perfil === 'admin'
  // Financeiro completo agora é admin apenas (sócio mantém sua versão
  // restrita de sempre) — nem diretor nem modulos_permitidos dão acesso.
  if (modulo === 'financeiro') return perfil.perfil === 'admin' || perfil.perfil === 'socio'
  // Sócio tem acesso restrito por regra fixa — só Veículos (Financeiro já
  // tratado acima).
  if (perfil.perfil === 'socio') return modulo === 'veiculos'
  if (perfil.perfil === 'admin' || perfil.perfil === 'diretor') return true
  return (perfil.modulos_permitidos ?? []).includes(modulo)
}

// Altura real da barra (base 4rem + área segura do iOS em modo standalone —
// resolve pra 0 em navegador normal/Android, então isso é inofensivo lá).
// A mesma expressão serve pra grudar o drawer de "Mais" logo acima da barra.
const ALTURA_BARRA = 'calc(4rem + env(safe-area-inset-bottom))'

// ── Componente ────────────────────────────────────────────────────────────────

function iniciais(nome: string) {
  return nome.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase()
}

// Fase E (01/12/2026): no celular a navegação fica só aqui embaixo. O "Mais"
// sempre aparece e reúne o que antes ficava no menu ☰ (troca de loja, Ver site
// e Sair), além dos módulos que não cabem na barra.
export default function AdminBottomBar({
  perfil, loja, lojas,
}: { perfil: UsuarioPerfil; loja: Loja | null; lojas: Loja[] }) {
  const pathname = usePathname()
  const router = useRouter()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [trocando, setTrocando] = useState<string | null>(null)

  const itens = ALL_ITEMS.filter(i => canSee(i.modulo, perfil))

  // 4 módulos na barra + "Mais".
  const barItens  = itens.slice(0, 4)
  const maisItens = itens.slice(4)

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + '/')
  }

  async function trocarLoja(id: string) {
    if (id === loja?.id) return
    setTrocando(id)
    try {
      await setLojaAtiva(id)
      setDrawerOpen(false)
      router.refresh()
    } finally {
      setTrocando(null)
    }
  }

  async function sair() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const maisAtivo = maisItens.some(i => isActive(i.href))

  return (
    <>
      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden bg-black/20 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <div
        className={`fixed left-0 right-0 z-40 md:hidden bg-white border-t border-[#E5E7EB] shadow-lg rounded-t-2xl transition-transform duration-200 ${
          drawerOpen ? 'translate-y-0' : 'translate-y-[calc(100%+5rem)]'
        }`}
        style={{ bottom: ALTURA_BARRA }}
        aria-hidden={!drawerOpen}
      >
        <div className="px-4 pt-4 pb-3 space-y-4 max-h-[70vh] overflow-y-auto">
          {lojas.length > 1 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF] mb-2">Loja</p>
              <div className="grid grid-cols-2 gap-2">
                {lojas.map(l => {
                  const ativa = l.id === loja?.id
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => void trocarLoja(l.id)}
                      disabled={!!trocando}
                      className={`min-h-[48px] flex items-center gap-2 px-3 rounded-xl border text-left transition-colors ${
                        ativa ? 'border-[#F5C842] bg-[#FEF9C3]' : 'border-[#E5E7EB] bg-white'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0"
                        style={{ background: 'linear-gradient(135deg, #F5C842 0%, #F59E0B 100%)', color: '#111' }}
                      >
                        {iniciais(l.nome)}
                      </span>
                      <span className="text-xs font-semibold text-[#111] leading-tight line-clamp-2">
                        {trocando === l.id ? 'Trocando…' : l.nome}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {maisItens.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {maisItens.map(item => {
                const active = isActive(item.href)
                return (
                  <Link
                    prefetch={false}
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex flex-col items-center gap-1 py-3 rounded-xl transition-colors ${
                      active ? 'bg-[#FEF9C3] text-[#B45309]' : 'text-[#6B7280] bg-[#F9FAFB]'
                    }`}
                  >
                    <item.Icon />
                    <span className="text-[11px] font-medium">{item.label}</span>
                  </Link>
                )
              })}
            </div>
          )}

          <div className="flex gap-2">
            <a
              href={loja?.dominio ? siteUrl(loja) : '/'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[44px] flex items-center justify-center rounded-xl border border-[#E5E7EB] text-sm font-medium text-[#374151]"
            >
              Ver site
            </a>
            <button
              type="button"
              onClick={() => void sair()}
              className="flex-1 min-h-[44px] rounded-xl border border-red-200 bg-red-50 text-sm font-medium text-red-700"
            >
              Sair
            </button>
          </div>
        </div>
      </div>

      <nav
        className="fixed bottom-0 left-0 right-0 z-40 flex md:hidden bg-white border-t border-[#E5E7EB]"
        style={{ height: ALTURA_BARRA, paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {barItens.map(item => {
          const active = isActive(item.href)
          return (
            <Link
              prefetch={false}
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#D97706]' : 'text-[#9CA3AF]'
              }`}
            >
              <item.Icon />
              <span className="text-[10px] font-semibold leading-none">{item.label}</span>
            </Link>
          )
        })}

        <button
          type="button"
          onClick={() => setDrawerOpen(v => !v)}
          aria-expanded={drawerOpen}
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
            drawerOpen || maisAtivo ? 'text-[#D97706]' : 'text-[#9CA3AF]'
          }`}
        >
          <IcoMais />
          <span className="text-[10px] font-semibold leading-none">Mais</span>
        </button>
      </nav>
    </>
  )
}
