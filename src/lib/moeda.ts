// Campo de dinheiro padrão do painel (Fase E, 01/12/2026).
//
// Enquanto digita: os pontos de milhar entram sozinhos (150000 → 150.000) e a
// vírgula é opcional para centavos (150000,5 → 150.000,5). Ao sair do campo
// completa os centavos (150.000,00). Ponto digitado é ignorado — quem digita
// "1.500" vê "1.500" do mesmo jeito.

/** Formata o que foi digitado, mantendo a vírgula se a pessoa digitou. */
export function mascararMoeda(digitado: string): string {
  const limpo = digitado.replace(/[^\d,]/g, '')
  const iVirgula = limpo.indexOf(',')
  const inteiro = (iVirgula >= 0 ? limpo.slice(0, iVirgula) : limpo).replace(/,/g, '').replace(/^0+(?=\d)/, '')
  const centavos = iVirgula >= 0 ? limpo.slice(iVirgula + 1).replace(/,/g, '').slice(0, 2) : null
  const comPontos = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  if (centavos === null) return comPontos
  return `${comPontos || '0'},${centavos}`
}

/** "150.000,50" → 150000.5 · vazio → null */
export function lerMoeda(texto: string | null | undefined): number | null {
  const t = (texto ?? '').replace(/[^\d,]/g, '')
  if (!t) return null
  const n = Number(t.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/** 150000.5 → "150.000,50" · null → "" */
export function formatarMoedaCampo(valor: number | null | undefined): string {
  if (valor == null || !Number.isFinite(valor)) return ''
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Ao sair do campo: completa os centavos ("150.000" → "150.000,00"). */
export function completarMoeda(texto: string): string {
  const n = lerMoeda(texto)
  return n == null ? '' : formatarMoedaCampo(n)
}
