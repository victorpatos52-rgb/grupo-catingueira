import Link from 'next/link'
import { Eye } from 'lucide-react'
import ImagemMiniatura from '@/components/ui/ImagemMiniatura'
import BotaoWhatsApp from '@/components/ui/BotaoWhatsApp'
import { formatarPreco } from '@/lib/utils'
import { caminhoVeiculo } from '@/lib/seo'
import { corTextoSeloNovo, ehNovo } from '@/lib/selo-novo'
import { getTenantLogoUrl } from '@/lib/tenant-assets'
import type { Loja } from '@/types'
import type { VeiculoCardDados } from '@/lib/dados-publicos'

// Server Component (Fase 2 parte B): o card já vem pronto no HTML, sem
// framer-motion e sem serializar o veículo inteiro. Só a miniatura e o botão
// de WhatsApp são client, e cada um recebe apenas o que precisa.

interface VeiculoCardProps {
  veiculo: VeiculoCardDados
  loja: Pick<Loja, 'whatsapp'> & { logo_url?: string | null; favicon_url?: string | null; cor_primaria?: string | null }
  /** Atraso da animação de entrada, em segundos. */
  delay?: number
}

export default function VeiculoCard({ veiculo, loja, delay = 0 }: VeiculoCardProps) {
  const capa = veiculo.fotos?.[0] ?? null
  const temOferta = !!veiculo.valor_oferta && veiculo.valor_oferta < veiculo.preco
  const href = caminhoVeiculo(veiculo)
  const novo = ehNovo(veiculo.created_at)

  return (
    <div
      className="card-entrada group flex flex-col overflow-hidden rounded-xl bg-white shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
      style={{ borderTop: '3px solid var(--cor-primaria)', animationDelay: `${Math.min(delay, 0.6)}s` }}
    >
      <Link href={href} className="relative aspect-[4/3] block overflow-hidden bg-[#F0F0F0]">
        {capa ? (
          <ImagemMiniatura
            src={capa}
            alt={`${veiculo.marca} ${veiculo.modelo}`}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-14 h-14 text-[#D0D0D0]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}

        {novo && (
          <span className="absolute top-3 left-3 z-[2] inline-flex items-center gap-1.5 rounded-full bg-[#111] pl-1 pr-2.5 py-1 shadow-md">
            <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={loja.favicon_url || getTenantLogoUrl({ logo_url: loja.logo_url ?? null })} alt="" className="w-[18px] h-[18px] object-contain" />
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.15em]" style={{ color: corTextoSeloNovo(loja.cor_primaria) }}>
              Novo
            </span>
          </span>
        )}

        {veiculo.status === 'reservado' && !novo && (
          <span
            className="absolute top-3 left-3 text-[10px] font-bold uppercase px-2.5 py-1 rounded tracking-widest text-[#3D3D3D]"
            style={{ backgroundColor: 'var(--cor-primaria)' }}
          >
            RESERVADO
          </span>
        )}

        {temOferta && (
          <span className="absolute top-3 right-3 text-[10px] font-bold uppercase px-2.5 py-1 rounded tracking-widest text-white bg-red-600">
            OFERTA
          </span>
        )}

        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <span
            className="inline-flex items-center gap-2 px-4 py-2.5 text-[#1A1A1A] text-xs font-bold uppercase tracking-wider rounded-md translate-y-3 group-hover:translate-y-0 transition-transform duration-300"
            style={{ backgroundColor: 'var(--cor-primaria)' }}
          >
            <Eye className="w-3.5 h-3.5" />
            VER DETALHES
          </span>
        </div>
      </Link>

      <div className="flex flex-col flex-1 p-4 gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color: 'var(--cor-primaria)' }}>
            {veiculo.marca}
          </p>
          <Link href={href}>
            <h3 className="font-[family-name:var(--font-barlow-condensed)] text-lg font-bold uppercase text-[#1A1A1A] leading-tight hover:text-[#3D3D3D] transition-colors">
              {veiculo.modelo}
            </h3>
          </Link>
          {veiculo.versao && (
            <p className="text-[#888] text-xs uppercase tracking-wider mt-0.5">{veiculo.versao}</p>
          )}
          <p className="text-[#888] text-sm mt-1">
            {veiculo.ano} · {veiculo.cambio}
          </p>
        </div>

        <div className="mt-auto">
          {temOferta ? (
            <>
              <p className="text-[#AAA] text-sm line-through">{formatarPreco(veiculo.preco)}</p>
              <p className="font-[family-name:var(--font-barlow-condensed)] text-2xl font-extrabold text-red-600">
                {formatarPreco(veiculo.valor_oferta!)}
              </p>
            </>
          ) : (
            <p
              className="font-[family-name:var(--font-barlow-condensed)] text-2xl font-extrabold"
              style={{ color: 'var(--cor-primaria)' }}
            >
              {formatarPreco(veiculo.preco)}
            </p>
          )}
        </div>

        <div className="flex gap-2 mt-1">
          <Link
            href={href}
            className="flex-1 text-center py-2 rounded-md text-xs font-bold uppercase tracking-wider hover:brightness-90 transition-all"
            style={{ backgroundColor: 'var(--cor-primaria)', color: 'white' }}
          >
            VER MAIS
          </Link>
          <BotaoWhatsApp
            whatsapp={loja.whatsapp}
            veiculo={{ marca: veiculo.marca, modelo: veiculo.modelo, ano: veiculo.ano }}
            texto="WhatsApp"
            tamanho="sm"
          />
        </div>
      </div>
    </div>
  )
}
