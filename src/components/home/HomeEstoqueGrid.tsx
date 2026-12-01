'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import VeiculoCard from '@/components/veiculo/VeiculoCard'
import type { VeiculoCardDados } from '@/lib/dados-publicos'
import type { Loja } from '@/types'

// Estoque da home com filtro por marca (Fase C, aprovado em 01/12/2026).
// Recebe todos os disponíveis já ordenados (NOVO primeiro, depois destaques).
// "Todas" mostra até 9; uma marca mostra os carros dela (até 9) e o link para
// ver todos no estoque.

const LIMITE = 9

interface Props {
  veiculos: VeiculoCardDados[]
  loja: Pick<Loja, 'whatsapp'> & { logo_url?: string | null; favicon_url?: string | null; cor_primaria?: string | null }
  tema: 'escuro' | 'claro'
}

export default function HomeEstoqueGrid({ veiculos, loja, tema }: Props) {
  const [marca, setMarca] = useState<string>('')

  const marcas = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of veiculos) m.set(v.marca, (m.get(v.marca) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
  }, [veiculos])

  const filtrados = marca ? veiculos.filter(v => v.marca === marca) : veiculos
  const visiveis = filtrados.slice(0, LIMITE)

  const chip = (ativo: boolean) =>
    tema === 'escuro'
      ? ativo
        ? { backgroundColor: 'var(--cor-primaria)', borderColor: 'var(--cor-primaria)', color: '#0A0A0A' }
        : { backgroundColor: 'transparent', borderColor: '#444', color: '#DDD' }
      : ativo
        ? { backgroundColor: 'var(--cor-primaria)', borderColor: 'var(--cor-primaria)', color: '#FFFFFF' }
        : { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#374151' }

  if (veiculos.length === 0) return null

  return (
    <div>
      {marcas.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-2 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap" role="tablist" aria-label="Filtrar por marca">
          {[['', veiculos.length] as [string, number], ...marcas].map(([m, n]) => (
            <button
              key={m || 'todas'}
              type="button"
              role="tab"
              aria-selected={marca === m}
              onClick={() => setMarca(m)}
              className="shrink-0 min-h-[44px] px-4 rounded-full border-[1.5px] text-[13px] font-bold uppercase tracking-wider transition-colors"
              style={chip(marca === m)}
            >
              {m || 'Todas'} ({n})
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visiveis.map((v, i) => (
          <VeiculoCard key={v.id} veiculo={v} loja={loja} delay={i * 0.06} />
        ))}
      </div>

      {marca && filtrados.length > LIMITE && (
        <p className="mt-6 text-center">
          <Link href={`/estoque?marca=${encodeURIComponent(marca)}`} className="underline underline-offset-4 font-semibold" style={{ color: 'var(--cor-primaria)' }}>
            Ver todos os {filtrados.length} {marca} no estoque
          </Link>
        </p>
      )}
    </div>
  )
}
