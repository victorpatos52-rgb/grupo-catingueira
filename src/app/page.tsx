import { getLoja } from '@/lib/getLoja'
import HomeCatingueira from '@/components/home/HomeCatingueira'
import HomeFelizardo from '@/components/home/HomeFelizardo'
import { buildWaHref, formatWA } from '@/lib/whatsapp'
import { buscarDestaquesHome, type VeiculoCardDados } from '@/lib/dados-publicos'

export async function generateMetadata() {
  const loja = await getLoja()
  return {
    title: `${loja?.nome ?? 'Catingueira Multimarcas'} | Veículos Seminovos`,
    description: loja?.sobre ?? `Veículos seminovos em ${loja?.cidade ?? 'Patos'}, ${loja?.estado ?? 'PB'}.`,
  }
}

export default async function HomePage() {
  const loja = await getLoja()

  const waNum = loja?.whatsapp ?? '83999671729'
  const waHref = buildWaHref(waNum, 'Olá! Vim pelo site e quero conhecer o estoque.')
  const waDisplay = formatWA(waNum)

  // Destaques com cache por loja (src/lib/dados-publicos.ts): view pública,
  // colunas do card, invalidado quando o admin muda um veículo.
  let destaques: VeiculoCardDados[] = []
  if (loja) {
    try {
      destaques = await buscarDestaquesHome(loja.id)
    } catch (err) {
      console.error('[HomePage] erro ao buscar destaques:', err)
    }
  }

  const isFelizardo = (loja?.nome ?? '').toLowerCase().includes('felizardo')

  const sobreTexto = loja?.sobre ?? (isFelizardo
    ? 'A Felizardo Veículos nasce em 2025 como um marco na continuidade de uma história familiar construída com paixão pelo setor automotivo. Fundada por Felipe Catingueira, a loja surge como uma homenagem ao seu pai, Felizardo, que dedicou sua vida ao mercado de veículos, deixando um legado de trabalho, honestidade e confiança.'
    : 'Empresa familiar com mais de 30 anos de história em Patos, no sertão da Paraíba. Somos referência em seminovos na região — transparência, qualidade e um atendimento que faz diferença na sua vida.')

  if (isFelizardo && loja) {
    return (
      <HomeFelizardo
        loja={loja}
        destaques={destaques}
        waHref={waHref}
        waDisplay={waDisplay}
        sobreTexto={sobreTexto}
      />
    )
  }

  if (!loja) return null

  return (
    <HomeCatingueira
      loja={loja}
      destaques={destaques}
      waHref={waHref}
      waDisplay={waDisplay}
      sobreTexto={sobreTexto}
    />
  )
}
