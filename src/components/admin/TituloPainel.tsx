'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

// Nome da aba do navegador no painel: "Vendas · Painel Felizardo Veículos".
// Antes toda aba mostrava o título do site público do domínio (até com a
// outra loja selecionada), o que confundia com várias abas abertas.
const SECOES: [string, string][] = [
  ['/admin/veiculos/novo', 'Novo veículo'],
  ['/admin/veiculos/', 'Editar veículo'],
  ['/admin/veiculos', 'Veículos'],
  ['/admin/vendas/nova', 'Nova venda'],
  ['/admin/vendas/', 'Venda'],
  ['/admin/vendas', 'Vendas'],
  ['/admin/crm', 'CRM'],
  ['/admin/leads', 'Leads'],
  ['/admin/financeiro', 'Financeiro'],
  ['/admin/dashboard', 'Dashboard'],
  ['/admin/usuarios', 'Usuários'],
  ['/admin/configuracoes', 'Configurações'],
]

export default function TituloPainel({ loja }: { loja: string | null }) {
  const pathname = usePathname()
  useEffect(() => {
    const secao = SECOES.find(([p]) => pathname === p || pathname.startsWith(p.endsWith('/') ? p : p + '/') || (p.endsWith('/') && pathname.startsWith(p)))?.[1]
    const painel = loja ? `Painel ${loja}` : 'Painel'
    document.title = secao ? `${secao} · ${painel}` : painel
  })
  return null
}
