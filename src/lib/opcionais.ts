import { adminSupabase } from '@/lib/supabase-server'
import { OPCIONAIS_PADRAO } from '@/lib/opcionais-padrao'

export { OPCIONAIS_PADRAO }

// Cadastro de opcionais por loja (tabela `opcionais`, migration 029).
// veiculos.opcionais guarda os NOMES; a lista abaixo é o que aparece para
// marcar no formulário e na ficha impressa.

export interface Opcional {
  id: string
  nome: string
  ordem: number
  ativo: boolean
}


export async function listarOpcionaisLoja(lojaId: string, { incluirInativos = false } = {}): Promise<Opcional[]> {
  let q = adminSupabase()
    .from('opcionais')
    .select('id, nome, ordem, ativo')
    .eq('loja_id', lojaId)
    .order('ordem')
    .order('nome')
  if (!incluirInativos) q = q.eq('ativo', true)
  const { data, error } = await q
  if (error) {
    console.error('[opcionais] erro ao listar:', error.message)
    return OPCIONAIS_PADRAO.map((nome, i) => ({ id: `padrao-${i}`, nome, ordem: i + 1, ativo: true }))
  }
  return (data ?? []) as Opcional[]
}

/** Só os nomes ativos (para o formulário do veículo). */
export async function nomesOpcionaisLoja(lojaId: string): Promise<string[]> {
  const lista = await listarOpcionaisLoja(lojaId)
  return lista.length > 0 ? lista.map(o => o.nome) : OPCIONAIS_PADRAO
}
