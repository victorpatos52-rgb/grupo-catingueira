import { NextResponse } from 'next/server'
import QRCode from 'qrcode'
import { adminSupabase } from '@/lib/supabase-server'
import { obterPerfilDaSessao } from '@/lib/sessao'
import { bloqueioPorLoja } from '@/lib/pdf-acesso'
import { getTenantLogoUrl } from '@/lib/tenant-assets'
import { corCssSegura, html, raw } from '@/lib/escape-html'

// Ficha do veículo para imprimir (A4) — Fase B, layout aprovado em 01/12/2026.
//
// Mantém tudo da ficha antiga (logo, slogan, marca/modelo, versão, cor, anos,
// combustível, KM, opcionais, preço de/por, motor, placa, pagamento, troca,
// rodapé) e acrescenta foto, câmbio, portas, Instagram e QR code da página do
// carro no site.
//
// Correções: os opcionais vêm do cadastro da loja (tabela `opcionais`) e são
// marcados por nome EXATO (antes um "match" por palavra marcava "Direção
// hidráulica" para quem tinha direção elétrica etc.); ano de fabricação e de
// modelo vêm das colunas certas; motor não repete mais a versão.
//
// ?imprimir=1 abre a janela de impressão sozinha (botão da lista de veículos).

/** "SRX 2.8 TURBO DIESEL" → "2.8 Turbo Diesel" · "Like 1.0" → "1.0" · sem cilindrada → null */
function extrairMotor(texto: string): string | null {
  const m = texto.match(/(?:^|[^\d.,])(\d[.,]\d)\b((?:\s+(?:turbo|tsi|tb|diesel|flex|t\d{3}))*)/i)
  if (!m) return null
  const extras = m[2].trim().split(/\s+/).filter(Boolean)
    .map(w => (/^t\d{3}$/i.test(w) || /^tsi$/i.test(w) || /^tb$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
  return [m[1].replace(',', '.'), ...extras].join(' ')
}

function formatarPreco(v: number) {
  return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatarWhats(n: string | null | undefined) {
  const d = (n ?? '').replace(/\D/g, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return n ?? ''
}

/** Texto escuro sobre cor clara (ex.: amarelo da Catingueira), branco sobre escura. */
function corTextoSobre(hex: string): string {
  const h = hex.replace('#', '')
  const c = h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6)
  const [r, g, b] = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.6 ? '#111827' : '#FFFFFF'
}

function dominioSeguro(d: string | null | undefined): string | null {
  const v = (d ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(v) ? v : null
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const autoImprimir = new URL(req.url).searchParams.get('imprimir') === '1'

  const perfil = await obterPerfilDaSessao()
  if (!perfil) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const supabase = adminSupabase()
  const { data: veiculo } = await supabase
    .from('veiculos')
    .select('*, loja:lojas(*)')
    .eq('id', id)
    .single()

  if (!veiculo) return NextResponse.json({ error: 'Veículo não encontrado' }, { status: 404 })
  // Sócio só enxerga veículos de propriedade dividida.
  if (perfil.perfil === 'socio' && veiculo.proprietario_tipo !== 'dividido') {
    return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })
  }
  // Veículo precisa ser da loja ativa do painel (seletor).
  const bloqueio = await bloqueioPorLoja(perfil, veiculo.loja_id)
  if (bloqueio) return bloqueio

  const loja = veiculo.loja as {
    nome: string
    whatsapp: string | null
    endereco: string | null
    cidade: string | null
    estado: string | null
    descricao: string | null
    logo_url: string | null
    cor_primaria: string | null
    instagram: string | null
    dominio: string | null
    ficha_pagamento?: string | null
    ficha_troca?: string | null
  }

  // Catálogo de opcionais da loja + qualquer opcional do carro fora do catálogo.
  const { data: catalogo } = await supabase
    .from('opcionais')
    .select('nome')
    .eq('loja_id', veiculo.loja_id)
    .eq('ativo', true)
    .order('ordem')
    .order('nome')
  const doCarro: string[] = (veiculo.opcionais ?? []).filter((o: string) => !!o?.trim())
  const chave = (s: string) => s.trim().toLowerCase()
  const temNoCarro = new Set(doCarro.map(chave))
  const lista: string[] = (catalogo ?? []).map(o => o.nome as string)
  const naLista = new Set(lista.map(chave))
  for (const o of doCarro) if (!naLista.has(chave(o))) lista.push(o)

  const cor = corCssSegura(loja.cor_primaria, '#1B3A6B')
  const corTexto = corTextoSobre(cor)
  const temOferta = !!veiculo.valor_oferta && Number(veiculo.valor_oferta) < Number(veiculo.preco)
  const slogan = loja.descricao?.trim() || 'Sua revenda multimarcas em Patos e região.'
  const enderecoLoja = loja.endereco?.trim() || [loja.cidade, loja.estado].filter(Boolean).join(' — ')
  const logoUrl = getTenantLogoUrl(loja)
  const capa: string | null = veiculo.fotos?.[0] ?? null
  const anoFab = veiculo.ano_fabricacao ?? veiculo.ano
  const anoMod = veiculo.ano_modelo ?? veiculo.ano
  const km = veiculo.km !== null && veiculo.km !== undefined ? `${Number(veiculo.km).toLocaleString('pt-BR')} km` : '—'
  const instagram = loja.instagram?.trim().replace(/^@/, '')
  const pagamento = loja.ficha_pagamento?.trim() || 'À vista, Pix, financiamento e consórcio'
  const troca = loja.ficha_troca?.trim() || 'Carro e moto'

  // QR para a página do carro no site (vendido/reservado continuam abrindo).
  const dominio = dominioSeguro(loja.dominio)
  let qrSvg = ''
  if (dominio) {
    try {
      qrSvg = await QRCode.toString(`https://www.${dominio.replace(/^www\./, '')}/veiculo/${veiculo.id}`, {
        type: 'svg',
        margin: 0,
        color: { dark: '#111827', light: '#FFFFFF' },
      })
    } catch {
      qrSvg = ''
    }
  }

  const chips = [`${anoFab}/${anoMod}`, km, veiculo.combustivel, veiculo.cambio].filter(Boolean)

  // "Modelo / versão" com os dois juntos (ex.: "Renegade 1.8") — quando a
  // versão era só "1.8" a célula parecia o motor. Motor sai da cilindrada
  // escrita no modelo ou na versão; sem ela, linha em branco para preencher.
  // Palavra toda minúscula ganha inicial maiúscula ("renegade" → "Renegade");
  // siglas e o que já veio com maiúscula ficam como foram digitados.
  const limpar = (t: string | null | undefined) =>
    (t ?? '').replace(/\s+/g, ' ').trim().replace(/\b[a-zà-ú]+\b/g, w => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
  const modeloVersao = [limpar(veiculo.modelo), limpar(veiculo.versao)].filter(Boolean).join(' ')
  const motor = extrairMotor(`${limpar(veiculo.modelo)} ${limpar(veiculo.versao)}`)

  function celula(rotulo: string, valor: unknown, classe = '') {
    return html`<div class="${classe}"><small>${rotulo}</small><b>${valor ?? '—'}</b></div>`
  }

  const pagina = html`<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Ficha — ${veiculo.marca} ${veiculo.modelo}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root { --cor: ${raw(cor)}; --sobre: ${raw(corTexto)}; --tinta: #111827; --cinza: #6B7280; --linha: #E5E7EB; }
  html, body { background: #E5E7EB; }
  body { font-family: Arial, Helvetica, sans-serif; color: var(--tinta); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .folha { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff; padding: 11mm 12mm 9mm; display: flex; flex-direction: column; gap: 4.5mm; }
  .topo { display: flex; align-items: center; justify-content: space-between; gap: 6mm; border-bottom: 3px solid var(--cor); padding-bottom: 4mm; }
  .topo img { height: 19mm; max-width: 80mm; object-fit: contain; }
  .slogan { font-size: 9.5pt; font-style: italic; color: var(--cinza); text-align: right; max-width: 70mm; }
  .titulo { display: flex; gap: 6mm; align-items: stretch; }
  .foto { width: 82mm; height: 62mm; border-radius: 3mm; overflow: hidden; background: #F3F4F6; flex-shrink: 0; }
  .foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .nome { flex: 1; display: flex; flex-direction: column; justify-content: center; min-width: 0; }
  .marca { font-size: 11pt; font-weight: 700; letter-spacing: .25em; color: var(--tinta); text-transform: uppercase; }
  .modelo { font-size: 34pt; font-weight: 900; line-height: 1; text-transform: uppercase; margin: 1mm 0 1.5mm; overflow-wrap: anywhere; }
  .versao { font-size: 13pt; color: var(--cinza); text-transform: uppercase; letter-spacing: .05em; }
  .chips { display: flex; gap: 2mm; margin-top: 4mm; flex-wrap: wrap; }
  .chip { border: 1.5px solid var(--tinta); border-radius: 99px; padding: 1.2mm 3.5mm; font-size: 10pt; font-weight: 700; }
  .secao { font-size: 9pt; font-weight: 700; letter-spacing: .2em; color: var(--tinta); text-transform: uppercase; margin-bottom: 2mm; }
  .grade { display: grid; grid-template-columns: repeat(4, 1fr); border: 1.5px solid var(--linha); border-radius: 3mm; overflow: hidden; }
  .grade div { padding: 2.6mm 3.5mm; border-right: 1.5px solid var(--linha); border-bottom: 1.5px solid var(--linha); }
  .grade div:nth-child(4n) { border-right: 0; }
  .grade .dupla { grid-column: span 2; border-bottom: 0; }
  .grade .dupla:last-child { border-right: 0; }
  .grade small { display: block; font-size: 7.5pt; font-weight: 700; color: var(--cinza); letter-spacing: .1em; text-transform: uppercase; margin-bottom: 1mm; }
  .grade b { font-size: 12.5pt; }
  .grade .branco b { display: block; border-bottom: 1px solid #9CA3AF; height: 5.5mm; }
  .ops { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.6mm 4mm; border: 1.5px solid var(--linha); border-radius: 3mm; padding: 3.5mm 4mm; }
  .op { font-size: 10pt; display: flex; align-items: center; gap: 2mm; color: #9CA3AF; }
  .op i { width: 4mm; height: 4mm; border: 1.5px solid #D1D5DB; border-radius: 1mm; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; font-style: normal; font-size: 8pt; }
  .op.sim { color: var(--tinta); font-weight: 700; }
  .op.sim i { background: var(--tinta); border-color: var(--tinta); color: #fff; }
  .preco { background: var(--cor); color: var(--sobre); border-radius: 4mm; padding: 5mm 7mm; display: flex; align-items: center; justify-content: space-between; gap: 6mm; }
  .de { font-size: 15pt; text-decoration: line-through; opacity: .75; font-weight: 700; margin-bottom: 1mm; }
  .por { font-size: 44pt; font-weight: 900; line-height: 1; white-space: nowrap; }
  .por span { font-size: 18pt; vertical-align: top; margin-right: 1.5mm; }
  .qr { background: #fff; border-radius: 3mm; padding: 2.5mm; text-align: center; color: var(--tinta); width: 38mm; flex-shrink: 0; }
  .qr svg { width: 32mm; height: 32mm; display: block; margin: 0 auto 1.2mm; }
  .qr p { font-size: 7.5pt; font-weight: 700; line-height: 1.25; }
  .condicoes { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
  .cond { border: 1.5px solid var(--linha); border-radius: 3mm; padding: 3mm 4mm; font-size: 10.5pt; }
  .cond small { display: block; font-size: 7.5pt; font-weight: 700; color: var(--cinza); letter-spacing: .1em; text-transform: uppercase; margin-bottom: 1mm; }
  .rodape { margin-top: auto; border-top: 1.5px solid var(--linha); padding-top: 3mm; display: flex; justify-content: space-between; gap: 4mm; font-size: 9pt; color: var(--cinza); }
  .rodape b { color: var(--tinta); }
  .acoes { position: fixed; right: 16px; bottom: 16px; display: flex; gap: 8px; }
  .acoes button { min-height: 44px; padding: 0 20px; border: 0; border-radius: 10px; background: #111827; color: #fff; font-weight: 700; font-size: 15px; cursor: pointer; }
  @media print { html, body { background: #fff; } .folha { margin: 0; } .acoes { display: none; } }
  @media screen and (max-width: 820px) { .folha { zoom: .45; } }
</style></head>
<body>
<div class="folha">
  <div class="topo">
    <img src="${logoUrl}" alt="${loja.nome}" />
    <p class="slogan">${slogan}</p>
  </div>

  <div class="titulo">
    <div class="foto">${capa ? html`<img src="${capa}" alt="" />` : ''}</div>
    <div class="nome">
      <p class="marca">${veiculo.marca}</p>
      <p class="modelo">${veiculo.modelo}</p>
      ${veiculo.versao ? html`<p class="versao">${veiculo.versao}</p>` : ''}
      <div class="chips">${chips.map(c => html`<span class="chip">${c}</span>`)}</div>
    </div>
  </div>

  <div>
    <p class="secao">Ficha técnica</p>
    <div class="grade">
      ${celula('Modelo / versão', modeloVersao)}
      ${celula('Cor', veiculo.cor)}
      ${celula('Ano fab.', anoFab)}
      ${celula('Ano mod.', anoMod)}
      ${celula('Combustível', veiculo.combustivel)}
      ${celula('KM', km)}
      ${celula('Câmbio', veiculo.cambio)}
      ${celula('Portas', veiculo.portas)}
      ${motor ? celula('Motor', motor, 'dupla') : html`<div class="branco dupla"><small>Motor</small><b></b></div>`}
      ${veiculo.placa?.trim()
        ? celula('Placa', veiculo.placa.trim().toUpperCase(), 'dupla')
        : html`<div class="branco dupla"><small>Placa</small><b></b></div>`}
    </div>
  </div>

  ${lista.length > 0 ? html`
  <div>
    <p class="secao">Opcionais</p>
    <div class="ops">
      ${lista.map(o => temNoCarro.has(chave(o))
        ? html`<span class="op sim"><i>✓</i>${o}</span>`
        : html`<span class="op"><i></i>${o}</span>`)}
    </div>
  </div>` : ''}

  <div class="preco">
    <div>
      ${temOferta
        ? html`<p class="de">DE R$ ${formatarPreco(veiculo.preco)}</p>
               <p class="por"><span>POR R$</span>${formatarPreco(veiculo.valor_oferta)}</p>`
        : html`<p class="por"><span>R$</span>${formatarPreco(veiculo.preco)}</p>`}
    </div>
    ${qrSvg ? html`<div class="qr">${raw(qrSvg)}<p>Aponte a câmera<br/>e veja fotos e detalhes</p></div>` : ''}
  </div>

  <div class="condicoes">
    <div class="cond"><small>Forma de pagamento</small>${pagamento}</div>
    <div class="cond"><small>Troca em veículo</small>${troca}</div>
  </div>

  <div class="rodape">
    <span><b>${loja.nome}</b>${enderecoLoja ? html` — ${enderecoLoja}` : ''}</span>
    <span>${loja.whatsapp ? html`WhatsApp <b>${formatarWhats(loja.whatsapp)}</b>` : ''}${instagram ? html` · @${instagram}` : ''}</span>
  </div>
</div>
<div class="acoes"><button type="button" onclick="window.print()">🖨 Imprimir</button></div>
${autoImprimir ? raw('<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},300)})</script>') : ''}
</body></html>`

  return new NextResponse(pagina.toString(), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}
