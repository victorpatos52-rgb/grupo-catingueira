'use client'

import { useState } from 'react'
import ScrollFade from '@/components/ui/ScrollFade'
import VeiculoForm from '@/components/admin/VeiculoForm'
import FotosVeiculoClient from './FotosVeiculoClient'
import CustosVeiculoClient from './CustosVeiculoClient'
import DocumentacaoVeiculoClient, { type AnexoComUrl } from './DocumentacaoVeiculoClient'
import VistoriaClient from './vistoria/VistoriaClient'
import HistoricoLojasVeiculo from './HistoricoLojasVeiculo'
import { ITENS_VISTORIA } from '@/lib/vistoriaItens'
import type { Veiculo, FinanceiroVeiculo, CustoManutencao, VeiculoAquisicao, VistoriaVeiculo, VeiculoTransferencia } from '@/types'

export type Aba = 'dados' | 'fotos' | 'financeiro' | 'checklist' | 'documentacao' | 'vistoria'

interface Props {
  veiculo: Veiculo
  financeiro: FinanceiroVeiculo | null
  custos: CustoManutencao[]
  lojaId: string
  podeVerDocumentacao: boolean
  podeVerFinanceiroCompleto: boolean
  aquisicao: VeiculoAquisicao | null
  anexos: AnexoComUrl[]
  vistoria: VistoriaVeiculo | null
  transferencias: VeiculoTransferencia[]
  lojaCadastroNome: string
  /** false quando a tabela de vistoria não existe no banco. */
  vistoriaDisponivel: boolean
  abaInicial?: Aba
  opcionaisDisponiveis?: string[]
}

export default function VeiculoTabs({ veiculo, financeiro, custos, lojaId, podeVerDocumentacao, podeVerFinanceiroCompleto, aquisicao, anexos, vistoria, transferencias, lojaCadastroNome, vistoriaDisponivel, abaInicial, opcionaisDisponiveis }: Props) {
  const [aba, setAba] = useState<Aba>(abaInicial ?? 'dados')

  const abas: { id: Aba; label: string }[] = [
    { id: 'dados', label: 'Dados' },
    { id: 'fotos', label: 'Fotos' },
    ...(podeVerFinanceiroCompleto ? [{ id: 'financeiro' as Aba, label: 'Financeiro' }] : []),
    { id: 'checklist', label: 'Checklist de Serviços' },
    { id: 'vistoria', label: 'Vistoria' },
    ...(podeVerDocumentacao ? [{ id: 'documentacao' as Aba, label: 'Documentação' }] : []),
  ]

  return (
    <div>
      <ScrollFade className="border-b border-[#E5E7EB] mb-6">
        <div className="flex gap-1">
          {abas.map(a => (
            <button
              key={a.id}
              onClick={() => setAba(a.id)}
              className={`px-5 py-2.5 text-sm rounded-t-lg transition-all -mb-px border-b-2 whitespace-nowrap shrink-0 ${
                aba === a.id
                  ? 'font-semibold text-[#111827] border-[#F5C842] bg-[#FEF9C3]'
                  : 'font-medium text-[#6B7280] border-transparent hover:text-[#111827] hover:bg-[#F9FAFB]'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      </ScrollFade>

      {aba === 'dados' && (
        <>
          <HistoricoLojasVeiculo
            lojaCadastroNome={lojaCadastroNome}
            criadoEm={veiculo.created_at}
            transferencias={transferencias}
          />
          <VeiculoForm veiculo={veiculo} lojaId={lojaId} hideFotos noRedirect opcionaisDisponiveis={opcionaisDisponiveis} />
        </>
      )}

      {aba === 'fotos' && (
        <FotosVeiculoClient
          veiculoId={veiculo.id}
          lojaId={lojaId}
          fotosIniciais={veiculo.fotos ?? []}
        />
      )}

      {aba === 'financeiro' && podeVerFinanceiroCompleto && (
        <CustosVeiculoClient
          veiculo={veiculo}
          financeiro={financeiro}
          custos={custos}
          lojaId={lojaId}
          secao="financeiro"
        />
      )}

      {aba === 'checklist' && (
        <CustosVeiculoClient
          veiculo={veiculo}
          financeiro={financeiro}
          custos={custos}
          lojaId={lojaId}
          secao="checklist"
        />
      )}

      {aba === 'vistoria' && (
        <VistoriaClient
          veiculoId={veiculo.id}
          lojaId={lojaId}
          itensConfig={ITENS_VISTORIA}
          vistoria={vistoria}
          disponivel={vistoriaDisponivel}
        />
      )}

      {aba === 'documentacao' && podeVerDocumentacao && (
        <DocumentacaoVeiculoClient
          veiculoId={veiculo.id}
          aquisicao={aquisicao}
          anexos={anexos}
          transferencias={transferencias}
        />
      )}
    </div>
  )
}
