// Selo "NOVO" nos carros recém-cadastrados (Fase C, aprovado em 01/12/2026).
export const DIAS_SELO_NOVO = 7

export function ehNovo(createdAt: string | null | undefined, agora = Date.now()): boolean {
  if (!createdAt) return false
  return agora - new Date(createdAt).getTime() < DIAS_SELO_NOVO * 86_400_000
}

/**
 * Cor do texto "NOVO" sobre o fundo preto do selo: a cor da loja quando ela é
 * clara o bastante (amarelo da Catingueira), senão branco (azul-marinho da
 * Felizardo ficava ilegível sobre o preto).
 */
export function corTextoSeloNovo(corPrimaria: string | null | undefined): string {
  const h = (corPrimaria ?? '').replace('#', '')
  const c = h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6)
  if (!/^[0-9a-f]{6}$/i.test(c)) return '#FFFFFF'
  const [r, g, b] = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.35 ? `#${c}` : '#FFFFFF'
}
