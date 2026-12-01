// Selo "NOVO" nos carros recém-cadastrados (Fase C, aprovado em 01/12/2026).
export const DIAS_SELO_NOVO = 7

export function ehNovo(createdAt: string | null | undefined, agora = Date.now()): boolean {
  if (!createdAt) return false
  return agora - new Date(createdAt).getTime() < DIAS_SELO_NOVO * 86_400_000
}
