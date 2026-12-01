/** Texto escuro sobre cor clara (amarelo da Catingueira), branco sobre escura (azul da Felizardo). */
export function corTextoSobre(hex: string | null | undefined): string {
  const h = (hex ?? '').replace('#', '')
  const c = h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6)
  if (!/^[0-9a-f]{6}$/i.test(c)) return '#111827'
  const [r, g, b] = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? '#111827' : '#FFFFFF'
}
