'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarOpcional, definirOpcionalAtivo, renomearOpcional } from '@/app/actions'

interface Opcional {
  id: string
  nome: string
  ativo: boolean
}

// Cadastro de opcionais da loja (Fase B). Mesmo visual dos outros cards de
// Configurações. Renomear atualiza os carros que já tinham o opcional;
// desativar só tira da lista para marcar (carros antigos mantêm).
export default function OpcionaisSection({ lojaId, lojaNome, opcionais }: { lojaId: string; lojaNome: string; opcionais: Opcional[] }) {
  const router = useRouter()
  const [novo, setNovo] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const [nomeEdit, setNomeEdit] = useState('')
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  async function rodar(chave: string, fn: () => Promise<{ ok: boolean; erro?: string }>) {
    setErro('')
    setOcupado(chave)
    const r = await fn()
    setOcupado(null)
    if (!r.ok) setErro(r.erro ?? 'Erro ao salvar.')
    else router.refresh()
    return r.ok
  }

  const ativos = opcionais.filter(o => o.ativo)
  const inativos = opcionais.filter(o => !o.ativo)

  const linha = (o: Opcional) => (
    <li key={o.id} className="flex items-center gap-2 py-2 border-b border-[#F3F4F6] last:border-0">
      {editando === o.id ? (
        <>
          <input
            value={nomeEdit}
            onChange={e => setNomeEdit(e.target.value)}
            maxLength={60}
            autoFocus
            className="flex-1 min-w-0 min-h-[44px] px-3 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#F5C842]"
          />
          <button
            type="button"
            disabled={ocupado === o.id}
            onClick={async () => { if (await rodar(o.id, () => renomearOpcional(o.id, nomeEdit))) setEditando(null) }}
            className="min-h-[44px] px-3 rounded-lg text-sm font-semibold bg-[#111827] text-white disabled:opacity-40"
          >
            Salvar
          </button>
          <button type="button" onClick={() => setEditando(null)} className="min-h-[44px] px-3 rounded-lg text-sm text-[#6B7280] border border-[#E5E7EB]">
            Cancelar
          </button>
        </>
      ) : (
        <>
          <span className={`flex-1 min-w-0 text-sm ${o.ativo ? 'text-[#111827]' : 'text-[#9CA3AF] line-through'}`}>{o.nome}</span>
          {o.ativo && (
            <button
              type="button"
              onClick={() => { setEditando(o.id); setNomeEdit(o.nome) }}
              className="min-h-[44px] px-3 rounded-lg text-xs text-[#6B7280] border border-[#E5E7EB] hover:text-[#111]"
            >
              Renomear
            </button>
          )}
          <button
            type="button"
            disabled={ocupado === o.id}
            onClick={() => rodar(o.id, () => definirOpcionalAtivo(o.id, !o.ativo))}
            className="min-h-[44px] px-3 rounded-lg text-xs text-[#6B7280] border border-[#E5E7EB] hover:text-[#111] disabled:opacity-40"
          >
            {o.ativo ? 'Desativar' : 'Reativar'}
          </button>
        </>
      )}
    </li>
  )

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm">
      <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider mb-1">Opcionais dos veículos</h2>
      <p className="text-[#9CA3AF] text-xs mb-4">
        Lista para marcar no cadastro e na ficha impressa — {lojaNome}. Renomear atualiza os carros que já tinham o opcional; desativar só tira da lista para os próximos.
      </p>

      <div className="flex gap-2 mb-4">
        <input
          value={novo}
          onChange={e => setNovo(e.target.value)}
          onKeyDown={async e => {
            if (e.key === 'Enter' && novo.trim()) {
              e.preventDefault()
              if (await rodar('novo', () => criarOpcional(lojaId, novo))) setNovo('')
            }
          }}
          maxLength={60}
          placeholder="Novo opcional (ex.: Capota marítima)"
          className="flex-1 min-w-0 min-h-[44px] px-3 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#F5C842]"
        />
        <button
          type="button"
          disabled={!novo.trim() || ocupado === 'novo'}
          onClick={async () => { if (await rodar('novo', () => criarOpcional(lojaId, novo))) setNovo('') }}
          className="min-h-[44px] px-4 rounded-lg text-sm font-semibold disabled:opacity-40"
          style={{ backgroundColor: 'var(--cor-primaria)', color: '#111' }}
        >
          + Adicionar
        </button>
      </div>

      {erro && <p className="text-red-600 text-xs mb-3">{erro}</p>}

      <ul>{ativos.map(linha)}</ul>

      {inativos.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-xs text-[#6B7280]">Desativados ({inativos.length})</summary>
          <ul className="mt-2">{inativos.map(linha)}</ul>
        </details>
      )}
    </div>
  )
}
