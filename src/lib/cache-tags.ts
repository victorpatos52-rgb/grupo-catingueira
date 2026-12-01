// Tags de cache do site público (Fase 2 parte B).
//
// O site público guarda em cache, por loja, o registro da loja e as listas de
// veículos. Toda action que muda algo que o site mostra chama
// `revalidarSitePublico()` (src/lib/revalidar-site.ts), e a próxima visita já
// vê o dado novo.

export const TAG_LOJAS = 'lojas'

/** Todas as listas de veículos do site (as duas lojas). */
export const TAG_VEICULOS = 'veiculos'

export function tagLoja(lojaId: string) {
  return `loja:${lojaId}`
}

export function tagVeiculos(lojaId: string) {
  return `veiculos:${lojaId}`
}

export function tagVeiculo(veiculoId: string) {
  return `veiculo:${veiculoId}`
}
