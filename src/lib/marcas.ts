// Marcas padronizadas (Fase C). O cadastro sugere esta lista e o servidor
// corrige apelidos comuns ao salvar (VW → Volkswagen, GM → Chevrolet…), para
// o filtro por marca do site não voltar a se dividir.

export const MARCAS = [
  'Audi', 'BMW', 'BYD', 'Caoa Chery', 'Chevrolet', 'Citroën', 'Fiat', 'Ford', 'Geely', 'GWM',
  'Honda', 'Hyundai', 'Jac', 'Jeep', 'Kia', 'Land Rover', 'Mercedes-Benz', 'Mitsubishi', 'Nissan',
  'Peugeot', 'Ram', 'Renault', 'Suzuki', 'Toyota', 'Volkswagen', 'Volvo',
]

const APELIDOS: Record<string, string> = {
  VW: 'Volkswagen', WV: 'Volkswagen', VOLKS: 'Volkswagen', VOLKSWAGEN: 'Volkswagen',
  GM: 'Chevrolet', CHEV: 'Chevrolet', CHEVROLET: 'Chevrolet',
  CAOACHERY: 'Caoa Chery', 'CAOA CHERY': 'Caoa Chery', CHERY: 'Caoa Chery',
  MERCEDES: 'Mercedes-Benz', 'MERCEDES BENZ': 'Mercedes-Benz', 'MERCEDES-BENZ': 'Mercedes-Benz',
  CITROEN: 'Citroën', 'LAND ROVER': 'Land Rover', 'GREAT WALL': 'GWM',
}

function chave(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase()
}

/** Devolve a grafia padrão da marca (ou o texto limpo, se não for conhecida). */
export function normalizarMarca(marca: string | null | undefined): string {
  const limpo = (marca ?? '').replace(/\s+/g, ' ').trim()
  if (!limpo) return limpo
  const k = chave(limpo)
  if (APELIDOS[k]) return APELIDOS[k]
  const conhecida = MARCAS.find(m => chave(m) === k)
  return conhecida ?? limpo
}
