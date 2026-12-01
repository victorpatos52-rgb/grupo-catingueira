export type StatusVeiculo = 'disponivel' | 'reservado' | 'vendido' | 'manutencao'
export type CondicaoVeiculo = 'novo' | 'seminovo' | 'usado'
export type Perfil = 'vendedor' | 'gerente' | 'diretor' | 'admin' | 'socio'
export type ProprietarioTipo = 'felipe' | 'dividido'
export type StatusLead = 'novo' | 'contato_feito' | 'negociando' | 'fechado' | 'perdido'
export type OrigemLead = 'site' | 'whatsapp' | 'instagram' | 'indicacao' | 'outros'
export type TipoInteracao = 'nota' | 'whatsapp' | 'ligacao' | 'visita' | 'proposta' | 'site'

export interface ImagensLanding {
  hero?: string | null
  secoes?: Record<string, string>
  /** Faixa de fotos livres (showroom, fachada, equipe etc.) no final da home pública — ver src/lib/landing-images.ts. */
  galeria?: string[]
}

export interface Loja {
  id: string
  nome: string
  dominio: string
  /** Migration 015, aplicada. Ver src/lib/getLoja.ts (LOJA_SLUG). */
  slug?: string
  whatsapp: string
  cor_primaria: string
  cor_secundaria: string
  logo_url: string | null
  /** Migration 013, aplicada — nula até upload em /admin/configuracoes. Ver src/lib/tenant-assets.ts. */
  favicon_url?: string | null
  endereco: string | null
  cidade: string | null
  estado: string | null
  /** Migration 016, pendente — ainda sem campo em /admin/configuracoes. */
  cep?: string | null
  maps_url: string | null
  descricao: string | null
  sobre: string | null
  missao: string | null
  visao: string | null
  horario: string | null
  instagram: string | null
  ficha_pagamento?: string | null
  ficha_troca?: string | null
  google_site_verification?: string | null
  meta_domain_verification?: string | null
  /** Migration 014, aplicada. Ver src/lib/landing-images.ts. */
  imagens_landing?: ImagensLanding | null
  created_at: string
}

export interface Veiculo {
  id: string
  loja_id: string
  marca: string
  modelo: string
  versao: string | null
  ano: number
  /** Pendente — migration 018, não aplicada ainda. Backfill = `ano` para veículos já cadastrados. Ver src/lib/vehicle-vocab.ts. */
  ano_fabricacao?: number
  /** Pendente — migration 018, não aplicada ainda. Backfill = `ano` para veículos já cadastrados. */
  ano_modelo?: number
  cor: string
  km: number
  combustivel: string
  cambio: string
  preco: number
  valor_oferta?: number | null
  proprietario_tipo?: ProprietarioTipo
  percentual_socio?: number | null
  placa: string | null
  chassi: string | null
  renavam: string | null
  tipo: string | null
  portas: number | null
  hodometro_venda: number | null
  descricao: string | null
  opcionais: string[]
  status: StatusVeiculo
  destaque: boolean
  fotos: string[]
  data_aquisicao: string
  created_at: string
  excluido?: boolean
  rascunho?: boolean
  /** Pendente — migration 018, não aplicada ainda. Default 'seminovo' no banco. */
  condicao?: CondicaoVeiculo
  /** Pendente — migration 018, não aplicada ainda. Publicação manual por veículo (ver VeiculoForm.tsx) — sem gerador de feed ainda. */
  publicar_olx?: boolean
  /** Pendente — migration 018, não aplicada ainda. */
  publicar_marketplace?: boolean
  /** Proposta — migration 020, não aplicada. Ids do catálogo de Autos da OLX (ver src/lib/olx-catalogo.ts). */
  olx_marca_id?: string | null
  olx_modelo_id?: string | null
  olx_versao_id?: string | null
  /** Proposta — migration 020. `id` enviado em ad_list[] no import da OLX (máx. 19 chars). */
  olx_ad_id?: string | null
  olx_status?: string | null
  olx_erro?: string | null
}

export interface CustoAdicional {
  descricao: string
  valor: number
}

export interface FinanceiroVeiculo {
  id: string
  veiculo_id: string
  loja_id: string
  custo_aquisicao: number
  custos_adicionais: CustoAdicional[]
  preco_venda: number | null
  data_venda: string | null
  created_at: string
  veiculo?: Pick<Veiculo, 'marca' | 'modelo' | 'ano' | 'data_aquisicao'> | null
}

export interface CustoManutencao {
  id: string
  veiculo_id: string
  loja_id: string
  categoria: string
  descricao: string
  valor: number
  data: string | null
  created_at: string
}

export interface Lead {
  id: string
  loja_id: string
  nome: string
  telefone: string
  email: string | null
  veiculo_id: string | null
  veiculo?: Pick<Veiculo, 'id' | 'marca' | 'modelo' | 'ano'> | null
  origem: OrigemLead
  status: StatusLead
  observacoes: string | null
  responsavel_id: string | null
  criado_por: string | null
  tags: string[]
  data_contato: string | null
  veiculo_interesse: string | null
  proximo_atendimento: string | null
  cpf: string | null
  data_nascimento: string | null
  profissao: string | null
  endereco: string | null
  created_at: string
}

export interface UsuarioPerfil {
  id: string
  loja_id: string
  loja?: Loja | null
  perfil: Perfil
  nome: string
  email?: string
  ativo: boolean
  modulos_permitidos: string[]
  created_at: string
  /** Lojas com acesso (usuarios_lojas, migration 024). Admin/diretor: todas, sem lista. */
  lojas_acesso?: string[]
}

export interface LeadInteracao {
  id: string
  lead_id: string
  loja_id: string
  usuario_id: string | null
  tipo: TipoInteracao
  descricao: string
  created_at: string
  usuario?: Pick<UsuarioPerfil, 'nome'> | null
}

export interface MensagemPadrao {
  id: string
  loja_id: string
  titulo: string
  mensagem: string
  created_at: string
}

export interface Lembrete {
  id: string
  loja_id: string
  lead_id: string | null
  veiculo_id: string | null
  tipo: 'pos_venda' | 'aniversario_compra' | 'aniversario_cliente' | 'financiamento' | 'visita' | 'personalizado' | 'promissoria'
  data_lembrete: string
  mensagem: string | null
  concluido: boolean
  created_at: string
  lead?: Pick<Lead, 'nome' | 'telefone'> | null
  veiculo?: Pick<Veiculo, 'marca' | 'modelo' | 'ano'> | null
  // Só presente em lembretes "virtuais" de promissória (nunca persistidos na
  // tabela lembretes — ver admin/dashboard/page.tsx) — referencia a venda pra
  // exibir nome/telefone do comprador e linkar pra tela de detalhe da venda.
  venda?: Pick<Venda, 'id' | 'comprador_nome' | 'comprador_telefone'> | null
}

export interface VistoriaVeiculo {
  id: string
  veiculo_id: string
  loja_id: string
  inspetor_id: string
  itens: Record<string, 'ok' | 'nok' | 'na'>
  observacoes: string | null
  aprovado: boolean
  created_at: string
}

export interface VeiculoAquisicao {
  id: string
  veiculo_id: string
  nome_vendedor: string | null
  documento_vendedor: string | null
  telefone_vendedor: string | null
  forma_pagamento_compra: string | null
  data_compra: string | null
  hora_compra: string | null
  valor_compra: number | null
  observacoes: string | null
  criado_em: string
}

export type EntidadeAnexo = 'veiculo' | 'venda'

export interface Anexo {
  id: string
  entidade_tipo: EntidadeAnexo
  entidade_id: string
  nome_arquivo: string
  /** Path do objeto no bucket privado `veiculos-documentos` (não é uma URL pública — bucket é privado) */
  url: string
  tipo_arquivo: string | null
  criado_por: string | null
  criado_em: string
  usuario?: Pick<UsuarioPerfil, 'nome'> | null
}

export interface DespesaLoja {
  id: string
  loja_id: string
  descricao: string
  categoria: string
  valor: number
  data: string
  recorrente: boolean
  created_at: string
}

export type VendaStatus = 'rascunho' | 'finalizada'

export interface Venda {
  id: string
  loja_id: string
  veiculo_id: string
  vendedor_id: string | null
  /** @deprecated substituído por numero_venda (autogerado) — coluna preservada só por histórico, não usada no código */
  numero_negociacao: string | null
  numero_venda?: string | null
  data_venda: string
  hora_venda?: string | null
  comprador_nome: string
  comprador_cpf: string | null
  comprador_rg: string | null
  comprador_identidade: string | null
  comprador_data_nasc: string | null
  comprador_estado_civil: string | null
  comprador_profissao: string | null
  comprador_endereco: string | null
  comprador_numero: string | null
  comprador_bairro: string | null
  comprador_cep: string | null
  comprador_cidade: string | null
  comprador_uf: string | null
  comprador_telefone: string | null
  comprador_email: string | null
  valor_venda: number
  desconto: number
  valor_liquido: number
  pagamento_dinheiro: number
  pagamento_cheque1_banco: string | null
  pagamento_cheque1_data: string | null
  pagamento_cheque1_valor: number
  pagamento_cheque2_banco: string | null
  pagamento_cheque2_data: string | null
  pagamento_cheque2_valor: number
  pagamento_duplicata1_banco: string | null
  pagamento_duplicata1_data: string | null
  pagamento_duplicata1_valor: number
  pagamento_duplicata2_banco: string | null
  pagamento_duplicata2_data: string | null
  pagamento_duplicata2_valor: number
  pagamento_financeira_nome: string | null
  pagamento_financeira_valor: number
  pagamento_outros_desc: string | null
  pagamento_outros_valor: number
  origem: string | null
  numero_fiscal: string | null
  inscricao_estadual: string | null
  hodometro_venda: number | null
  observacoes: string | null
  documentos_urls: string[]
  status: VendaStatus
  created_at: string
  veiculo?: Pick<Veiculo, 'id' | 'marca' | 'modelo' | 'ano' | 'fotos' | 'preco' | 'placa' | 'cor' | 'km' | 'cambio' | 'combustivel' | 'versao'> | null
  vendedor?: Pick<UsuarioPerfil, 'nome'> | null
}

export interface VeiculoTransferencia {
  id: string
  veiculo_id: string
  loja_origem_id: string
  loja_destino_id: string
  data_transferencia: string
  transferido_por: string | null
  observacoes: string | null
  loja_origem?: Pick<Loja, 'nome'> | null
  loja_destino?: Pick<Loja, 'nome'> | null
  /** Quem fez a transferência (join em usuarios_perfil via transferido_por). */
  usuario?: Pick<UsuarioPerfil, 'nome'> | null
}

export interface VeiculoRecebidoVenda {
  id: string
  venda_id: string
  venda_pagamento_id: string | null
  veiculo_criado_id: string | null
  marca: string
  modelo: string
  ano: number | null
  placa: string | null
  cor: string | null
  valor_entrada: number | null
  observacoes: string | null
  criado_em: string
}

export type TipoPagamentoVenda = 'dinheiro' | 'pix' | 'cheque' | 'duplicata' | 'financeira' | 'veiculo' | 'outros'

export interface VendaPagamentoDetalhes {
  banco?: string | null
  numero?: string | null
  data?: string | null
  nome?: string | null
  marca?: string | null
  modelo?: string | null
  ano?: number | string | null
  placa?: string | null
  cor?: string | null
  observacoes?: string | null
  descricao?: string | null
}

export interface VendaPagamento {
  id: string
  venda_id: string
  tipo: TipoPagamentoVenda
  valor: number
  detalhes: VendaPagamentoDetalhes | null
  veiculo_recebido_id: string | null
  criado_em: string
  veiculo_recebido?: Pick<VeiculoRecebidoVenda, 'marca' | 'modelo' | 'ano' | 'placa' | 'cor'> | null
}

export interface VendaPromissoria {
  id: string
  venda_id: string
  numero_parcela: number
  valor: number
  vencimento: string
  pago: boolean
  data_pagamento: string | null
  observacoes: string | null
  criado_em: string
}

export type TipoLancamento = 'entrada' | 'saida'

export interface LancamentoFinanceiro {
  id: string
  loja_id: string
  tipo: TipoLancamento
  categoria: string
  descricao: string | null
  valor: number
  valor_retornado_banco: number | null
  data: string
  recorrente: boolean
  venda_id: string | null
  criado_por: string | null
  criado_em: string
  despesa_origem_id?: string | null
  venda?: Pick<Venda, 'id' | 'numero_venda' | 'comprador_nome'> | null
}

// Retorno padrão de Server Action que pode falhar: em produção o Next esconde
// a mensagem de qualquer throw, então o erro real vai no payload.
export type ResultadoAcao<T extends object = object> = ({ ok: true } & T) | { ok: false; erro: string }
