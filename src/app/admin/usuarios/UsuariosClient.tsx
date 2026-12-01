'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { criarUsuario, resetarSenha, atualizarUsuario, deleteUser } from '@/app/actions'
import Modal from '@/components/ui/Modal'
import type { UsuarioPerfil, Loja, Perfil } from '@/types'

// ── Constantes ────────────────────────────────────────────────────────────────

const TODOS_MODULOS = [
  'dashboard',
  'veiculos',
  'crm',
  'vendas',
  'financeiro',
  'usuarios',
] as const

type Modulo = typeof TODOS_MODULOS[number]

const MODULO_LABEL: Record<Modulo, string> = {
  dashboard:  'Dashboard',
  veiculos:   'Veículos',
  crm:        'CRM',
  vendas:     'Vendas',
  financeiro: 'Financeiro',
  usuarios:   'Usuários',
}

// Módulos antigos gravados em alguns usuários (sem acento no banco).
const ROTULO_EXTRA: Record<string, string> = { relatorios: 'Relatórios', configuracoes: 'Configurações' }
function rotuloModulo(m: string) {
  return MODULO_LABEL[m as Modulo] ?? ROTULO_EXTRA[m] ?? m
}

const MODULO_COR: Record<Modulo, string> = {
  dashboard:  'bg-blue-50 text-blue-700 border-blue-200',
  veiculos:   'bg-gray-100 text-gray-700 border-gray-200',
  crm:        'bg-purple-50 text-purple-700 border-purple-200',
  vendas:     'bg-amber-50 text-amber-700 border-amber-200',
  financeiro: 'bg-green-50 text-green-700 border-green-200',
  usuarios:   'bg-red-50 text-red-700 border-red-200',
}

const MODULOS_POR_PERFIL: Record<Perfil, Modulo[]> = {
  vendedor: ['veiculos', 'crm', 'vendas'],
  gerente:  ['veiculos', 'crm', 'vendas', 'financeiro'],
  diretor:  [...TODOS_MODULOS],
  admin:    [...TODOS_MODULOS],
  socio:    ['veiculos', 'financeiro'],
}

// ── Tipos ─────────────────────────────────────────────────────────────────────

type UsuarioComEmail = UsuarioPerfil & {
  loja: Loja | null
  email: string
  modulos_permitidos: string[]  // explícito: normalizado para [] em page.tsx antes de serializar
  lojas_acesso: string[]        // sempre inclui a loja padrão (page.tsx)
}

interface Props {
  perfil: UsuarioPerfil
  usuarios: UsuarioComEmail[]
  lojas: Loja[]
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const PERFIS: Perfil[] = ['vendedor', 'gerente', 'diretor', 'admin', 'socio']

const perfilBadge: Record<Perfil, string> = {
  vendedor: 'bg-blue-50 text-blue-700 border-blue-200',
  gerente:  'bg-orange-50 text-orange-700 border-orange-200',
  diretor:  'bg-purple-50 text-purple-700 border-purple-200',
  admin:    'bg-red-50 text-red-700 border-red-200',
  socio:    'bg-teal-50 text-teal-700 border-teal-200',
}

// 'socio' só pode ser vinculado à loja Felizardo — mesmo critério (ilike
// '%felizardo%') já usado em outros pontos do projeto (ex: gerar_numero_venda).
function ehLojaFelizardo(loja: Loja): boolean {
  return loja.dominio.toLowerCase().includes('felizardo')
}

function getIniciais(nome: string) {
  const p = nome.trim().split(' ')
  if (p.length >= 2) return (p[0][0] + p[p.length - 1][0]).toUpperCase()
  return nome.slice(0, 2).toUpperCase()
}

function gerarSenha() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!'
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// ── Estilos base ──────────────────────────────────────────────────────────────

const inputCls  = 'w-full bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 py-2 text-[#111] text-sm focus:outline-none focus:border-[#F5C842] focus:ring-2 focus:ring-[#FEF9C3] transition-all placeholder-[#D1D5DB]'
const labelCls  = 'block text-[#6B7280] text-xs font-semibold uppercase tracking-wider mb-1.5'
const selectCls = `${inputCls} cursor-pointer`

// ── ModulosCheckbox ───────────────────────────────────────────────────────────

function ModulosCheckbox({
  value,
  onChange,
}: {
  value: string[]
  onChange: (v: string[]) => void
}) {
  function toggle(modulo: Modulo) {
    if (value.includes(modulo)) {
      onChange(value.filter(m => m !== modulo))
    } else {
      onChange([...value, modulo])
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {TODOS_MODULOS.map(modulo => {
        const ativo = value.includes(modulo)
        return (
          <button
            key={modulo}
            type="button"
            onClick={() => toggle(modulo)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
              ativo
                ? 'bg-[#FEF9C3] border-[#F5C842] text-[#92400E]'
                : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB] hover:text-[#374151]'
            }`}
          >
            <span
              className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                ativo ? 'bg-[#F5C842] border-[#F59E0B]' : 'border-[#D1D5DB] bg-white'
              }`}
            >
              {ativo && (
                <svg className="w-2.5 h-2.5 text-[#92400E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
            {MODULO_LABEL[modulo]}
          </button>
        )
      })}
    </div>
  )
}

// ── CampoLojas ────────────────────────────────────────────────────────────────
// "Lojas com acesso" (checkboxes, mesmo visual dos módulos) + "Loja padrão"
// (só entre as marcadas). Admin/diretor: acesso a todas, sem checkboxes.
// Validado de novo no servidor (validarLojasAcesso em actions.ts).

function ehPerfilTodasLojas(p: Perfil) {
  return p === 'admin' || p === 'diretor'
}

function CampoLojas({
  perfilAlvo,
  lojas,
  lojasPadraoPermitidas,
  marcadas,
  onMarcadas,
  padrao,
  onPadrao,
}: {
  perfilAlvo: Perfil
  lojas: Loja[]
  /** Lojas que o gestor pode usar como loja padrão (diretor: só a dele). */
  lojasPadraoPermitidas: Loja[]
  marcadas: string[]
  onMarcadas: (v: string[]) => void
  padrao: string
  onPadrao: (v: string) => void
}) {
  const todas = ehPerfilTodasLojas(perfilAlvo)
  const opcoes = perfilAlvo === 'socio' ? lojas.filter(ehLojaFelizardo) : lojas
  const idsPadraoPermitidos = new Set(lojasPadraoPermitidas.map(l => l.id))
  const opcoesPadrao = opcoes.filter(l => idsPadraoPermitidos.has(l.id) && (todas || marcadas.includes(l.id)))

  function toggle(lojaId: string) {
    const novas = marcadas.includes(lojaId) ? marcadas.filter(id => id !== lojaId) : [...marcadas, lojaId]
    onMarcadas(novas)
    // Loja padrão desmarcada → passa para a primeira marcada que puder ser padrão.
    if (!novas.includes(padrao)) {
      onPadrao(opcoes.find(l => novas.includes(l.id) && idsPadraoPermitidos.has(l.id))?.id ?? '')
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls}>Lojas com acesso</label>
        {todas ? (
          <p className="text-sm text-[#374151] bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 py-2">
            Acesso a todas as lojas
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {opcoes.map(l => {
              const ativo = marcadas.includes(l.id)
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => toggle(l.id)}
                  aria-pressed={ativo}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                    ativo
                      ? 'bg-[#FEF9C3] border-[#F5C842] text-[#92400E]'
                      : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB] hover:text-[#374151]'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      ativo ? 'bg-[#F5C842] border-[#F59E0B]' : 'border-[#D1D5DB] bg-white'
                    }`}
                  >
                    {ativo && (
                      <svg className="w-2.5 h-2.5 text-[#92400E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                  {l.nome}
                </button>
              )
            })}
          </div>
        )}
        {perfilAlvo === 'socio' && (
          <p className="text-[#9CA3AF] text-xs mt-1">Sócio só pode ser vinculado à loja Felizardo.</p>
        )}
      </div>
      <div>
        <label className={labelCls}>Loja padrão</label>
        <select value={padrao} onChange={e => onPadrao(e.target.value)} className={selectCls}>
          {opcoesPadrao.length === 0 && <option value="">Marque uma loja acima</option>}
          {opcoesPadrao.map(l => (
            <option key={l.id} value={l.id}>{l.nome}</option>
          ))}
        </select>
        <p className="text-[#9CA3AF] text-xs mt-1">Loja que abre ao entrar no painel.</p>
      </div>
    </div>
  )
}

/** Erro de validação das lojas no navegador (o servidor confere de novo). */
function erroLojas(perfilAlvo: Perfil, marcadas: string[], padrao: string): string | null {
  if (!padrao) return 'Escolha a loja padrão.'
  if (ehPerfilTodasLojas(perfilAlvo)) return null
  if (marcadas.length === 0) return 'Marque pelo menos uma loja com acesso.'
  if (!marcadas.includes(padrao)) return 'A loja padrão precisa estar entre as lojas marcadas.'
  return null
}

// ── Componente principal ──────────────────────────────────────────────────────

export default function UsuariosClient({ perfil, usuarios, lojas }: Props) {
  const router = useRouter()
  // Ninguém atribui perfil acima do próprio (validado de novo no servidor).
  const perfisPermitidos = perfil.perfil === 'admin' ? PERFIS : PERFIS.filter(p => p !== 'admin')
  // Diretor só gerencia usuários cuja loja padrão é a dele (exigirAlcance em
  // actions.ts); pode dar acesso a qualquer loja. Admin: qualquer loja.
  const lojasPadraoPermitidas = perfil.perfil === 'admin' ? lojas : lojas.filter(l => l.id === perfil.loja_id)
  const lojaPadraoInicial = lojasPadraoPermitidas[0]?.id ?? lojas[0]?.id ?? ''
  const nomeLoja = (id: string) => lojas.find(l => l.id === id)?.nome ?? '—'

  const [modal,           setModal]           = useState<'criar' | 'editar' | null>(null)
  const [editandoUsuario, setEditandoUsuario] = useState<UsuarioComEmail | null>(null)
  const [credenciais,     setCredenciais]     = useState<{ email: string; senha: string } | null>(null)
  const [senhasReset,     setSenhasReset]     = useState<Record<string, string>>({})

  // ── Criar form ────────────────────────────────────────────────────────────
  const [nomeNovo,     setNomeNovo]     = useState('')
  const [emailNovo,    setEmailNovo]    = useState('')
  const [senhaNova,    setSenhaNova]    = useState('')
  const [perfilNovo,   setPerfilNovo]   = useState<Perfil>('vendedor')
  const [lojaIdNova,   setLojaIdNova]   = useState(lojaPadraoInicial)
  const [lojasNovas,   setLojasNovas]   = useState<string[]>(lojaPadraoInicial ? [lojaPadraoInicial] : [])
  const [modulosNovos, setModulosNovos] = useState<string[]>(MODULOS_POR_PERFIL['vendedor'])
  const [criandoLoad,  setCriandoLoad]  = useState(false)
  const [criandoErro,  setCriandoErro]  = useState<string | null>(null)

  // ── Editar form ───────────────────────────────────────────────────────────
  const [nomeEdit,     setNomeEdit]     = useState('')
  const [perfilEdit,   setPerfilEdit]   = useState<Perfil>('vendedor')
  const [lojaIdEdit,   setLojaIdEdit]   = useState('')
  const [lojasEdit,    setLojasEdit]    = useState<string[]>([])
  const [ativoEdit,    setAtivoEdit]    = useState(true)
  const [modulosEdit,  setModulosEdit]  = useState<string[]>([])
  const [editandoLoad, setEditandoLoad] = useState(false)
  const [editandoErro, setEditandoErro] = useState<string | null>(null)

  // ── Row loading ───────────────────────────────────────────────────────────
  const [resetLoad,  setResetLoad]  = useState<string | null>(null)
  const [toggleLoad, setToggleLoad] = useState<string | null>(null)
  const [deleteLoad, setDeleteLoad] = useState<string | null>(null)
  const [menuAberto, setMenuAberto] = useState<string | null>(null)

  // ── Handlers ─────────────────────────────────────────────────────────────

  function abrirCriar() {
    setNomeNovo(''); setEmailNovo(''); setSenhaNova(gerarSenha())
    setPerfilNovo('vendedor'); setLojaIdNova(lojaPadraoInicial)
    setLojasNovas(lojaPadraoInicial ? [lojaPadraoInicial] : [])
    setModulosNovos(MODULOS_POR_PERFIL['vendedor'])
    setCriandoErro(null); setModal('criar')
  }

  function abrirEditar(u: UsuarioComEmail) {
    setMenuAberto(null)
    setEditandoUsuario(u)
    setNomeEdit(u.nome); setPerfilEdit(u.perfil)
    setLojaIdEdit(u.loja_id); setAtivoEdit(u.ativo)
    setLojasEdit(u.lojas_acesso?.length ? u.lojas_acesso : [u.loja_id])
    setModulosEdit(u.modulos_permitidos ?? MODULOS_POR_PERFIL[u.perfil])
    setEditandoErro(null); setModal('editar')
  }

  function fecharModal() { setModal(null); setEditandoUsuario(null) }

  function handlePerfilCriarChange(p: Perfil) {
    setPerfilNovo(p)
    setModulosNovos(MODULOS_POR_PERFIL[p])
    if (p === 'socio') {
      const felizardo = lojas.find(ehLojaFelizardo)
      if (felizardo) { setLojaIdNova(felizardo.id); setLojasNovas([felizardo.id]) }
    }
  }

  function handlePerfilEditarChange(p: Perfil) {
    setPerfilEdit(p)
    setModulosEdit(MODULOS_POR_PERFIL[p])
    if (p === 'socio') {
      const felizardo = lojas.find(ehLojaFelizardo)
      if (felizardo) { setLojaIdEdit(felizardo.id); setLojasEdit([felizardo.id]) }
    }
  }

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault()
    if (!senhaNova.trim()) { setCriandoErro('Gere ou digite uma senha'); return }
    const erroL = erroLojas(perfilNovo, lojasNovas, lojaIdNova)
    if (erroL) { setCriandoErro(erroL); return }
    setCriandoLoad(true); setCriandoErro(null)
    try {
      const r = await criarUsuario({
        email: emailNovo, senha: senhaNova, nome: nomeNovo,
        perfil: perfilNovo, loja_id: lojaIdNova,
        lojas_acesso: ehPerfilTodasLojas(perfilNovo) ? undefined : lojasNovas,
        modulos_permitidos: modulosNovos,
      })
      if (!r.ok) { setCriandoErro(r.erro); return }
      setCredenciais({ email: emailNovo, senha: senhaNova })
      fecharModal(); router.refresh()
    } catch (err: unknown) {
      setCriandoErro(err instanceof Error ? err.message : 'Erro ao criar usuário')
    } finally {
      setCriandoLoad(false)
    }
  }

  async function handleEditar(e: React.FormEvent) {
    e.preventDefault()
    if (!editandoUsuario) return
    const erroL = erroLojas(perfilEdit, lojasEdit, lojaIdEdit)
    if (erroL) { setEditandoErro(erroL); return }
    setEditandoLoad(true); setEditandoErro(null)
    try {
      const r = await atualizarUsuario(editandoUsuario.id, {
        nome: nomeEdit, perfil: perfilEdit,
        loja_id: lojaIdEdit,
        lojas_acesso: ehPerfilTodasLojas(perfilEdit) ? undefined : lojasEdit,
        ativo: ativoEdit, modulos_permitidos: modulosEdit,
      })
      if (!r.ok) { setEditandoErro(r.erro); return }
      fecharModal(); router.refresh()
    } catch (err: unknown) {
      setEditandoErro(err instanceof Error ? err.message : 'Erro ao atualizar')
    } finally {
      setEditandoLoad(false)
    }
  }

  async function handleResetSenha(userId: string) {
    setMenuAberto(null)
    if (!confirm('Gerar nova senha aleatória para este usuário?')) return
    setResetLoad(userId)
    try {
      const r = await resetarSenha(userId)
      if (!r.ok) { alert(r.erro); return }
      setSenhasReset(prev => ({ ...prev, [userId]: r.novaSenha }))
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao resetar senha')
    } finally {
      setResetLoad(null)
    }
  }

  async function handleToggleAtivo(u: UsuarioComEmail) {
    setMenuAberto(null)
    setToggleLoad(u.id)
    try {
      const r = await atualizarUsuario(u.id, {
        nome: u.nome, perfil: u.perfil, loja_id: u.loja_id,
        ativo: !u.ativo, modulos_permitidos: u.modulos_permitidos ?? [],
      })
      if (!r.ok) { alert(r.erro); return }
      router.refresh()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar')
    } finally {
      setToggleLoad(null)
    }
  }

  async function handleDeletar(u: UsuarioComEmail) {
    setMenuAberto(null)
    if (!confirm(`Deletar o usuário "${u.nome}" (${u.email})?\n\nEsta ação não pode ser desfeita.`)) return
    setDeleteLoad(u.id)
    try {
      const r = await deleteUser(u.id)
      if (!r.ok) { alert(r.erro); return }
      router.refresh()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao deletar')
    } finally {
      setDeleteLoad(null)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────


  // Menu de ações (Editar, Reset senha, Ativar/Desativar, Deletar) — o mesmo
  // na tabela do PC e nos cards do celular.
  function renderAcoes(u: UsuarioComEmail) {
    return (
                      <div className="flex flex-col gap-1">
                        <div className="relative">
                          <button
                            onClick={() => setMenuAberto(v => v === u.id ? null : u.id)}
                            aria-label="Ações"
                            aria-haspopup="menu"
                            aria-expanded={menuAberto === u.id}
                            className="flex items-center justify-center w-11 h-11 rounded-lg border border-[#E5E7EB] hover:border-[#D1D5DB] hover:bg-[#F9FAFB] transition-colors text-[#6B7280]"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6h.01M12 12h.01M12 18h.01" />
                            </svg>
                          </button>
                          {menuAberto === u.id && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setMenuAberto(null)} />
                              <div className="absolute right-0 top-full mt-1 bg-white border border-[#E5E7EB] rounded-xl shadow-lg z-20 py-1 min-w-[170px] overflow-hidden">
                                <button
                                  onClick={() => abrirEditar(u)}
                                  className="w-full text-left px-4 py-3 text-sm text-[#374151] hover:bg-[#F9FAFB] transition-colors"
                                >
                                  Editar
                                </button>
                                {u.id !== perfil.id && (
                                  <>
                                    <button
                                      onClick={() => handleResetSenha(u.id)}
                                      disabled={resetLoad === u.id}
                                      className="w-full text-left px-4 py-3 text-sm text-[#374151] hover:bg-amber-50 hover:text-amber-700 transition-colors disabled:opacity-50"
                                    >
                                      {resetLoad === u.id ? 'Gerando...' : 'Reset senha'}
                                    </button>
                                    <button
                                      onClick={() => handleToggleAtivo(u)}
                                      disabled={toggleLoad === u.id}
                                      className={`w-full text-left px-4 py-3 text-sm transition-colors disabled:opacity-50 ${
                                        u.ativo
                                          ? 'text-[#374151] hover:bg-red-50 hover:text-red-600'
                                          : 'text-[#374151] hover:bg-green-50 hover:text-green-700'
                                      }`}
                                    >
                                      {toggleLoad === u.id ? 'Salvando...' : u.ativo ? 'Desativar' : 'Ativar'}
                                    </button>
                                    <button
                                      onClick={() => handleDeletar(u)}
                                      disabled={deleteLoad === u.id}
                                      className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                                    >
                                      {deleteLoad === u.id ? 'Deletando...' : 'Deletar'}
                                    </button>
                                  </>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                        {senhasReset[u.id] && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-amber-600 text-xs">Nova senha:</span>
                            <code className="bg-amber-50 text-amber-700 text-xs px-1.5 py-0.5 rounded-lg border border-amber-200 font-mono">
                              {senhasReset[u.id]}
                            </code>
                            <button
                              onClick={() => navigator.clipboard.writeText(senhasReset[u.id])}
                              className="text-amber-500 text-xs hover:underline"
                            >
                              Copiar
                            </button>
                          </div>
                        )}
                      </div>
    )
  }

  return (
    <div className="p-4 md:p-8 pb-24 md:pb-8">

      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-[family-name:var(--font-barlow-condensed)] text-3xl font-black uppercase text-[#111]">
            Usuários
          </h1>
          <p className="text-[#6B7280] text-sm mt-1">{usuarios.length} usuário(s)</p>
        </div>
        <button
          onClick={abrirCriar}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#92400E] bg-[#FEF9C3] border border-[#F5C842] hover:bg-[#FEF08A] transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="sm:hidden">Novo</span>
          <span className="hidden sm:inline">Criar usuário</span>
        </button>
      </div>

      {/* Credenciais pós-criação */}
      {credenciais && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-green-700 font-semibold text-sm mb-3">✅ Usuário criado com sucesso!</p>
              <div className="space-y-2">
                {[
                  { label: 'Email', value: credenciais.email },
                  { label: 'Senha', value: credenciais.senha },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center gap-3">
                    <span className="text-green-600 text-xs font-medium w-12">{label}</span>
                    <code className="bg-white border border-green-200 text-green-800 px-2.5 py-1 rounded-lg text-sm font-mono">
                      {value}
                    </code>
                    <button
                      onClick={() => navigator.clipboard.writeText(value)}
                      className="text-green-600 text-xs hover:underline"
                    >
                      Copiar
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-green-600 text-xs mt-3">⚠️ Anote estas credenciais — não serão exibidas novamente.</p>
            </div>
            <button onClick={() => setCredenciais(null)} className="text-green-400 hover:text-green-600 shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Tabela */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-sm">
        {usuarios.length === 0 ? (
          <p className="px-5 py-12 text-center text-[#9CA3AF] text-sm">Nenhum usuário cadastrado.</p>
        ) : (
          <>
          {/* Celular (Fase E): um card por usuário, com o menu ⋯ à mão. */}
          <ul className="md:hidden divide-y divide-[#F3F4F6]">
            {usuarios.map(u => (
              <li key={u.id} className="px-4 py-3 flex gap-3 items-start">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 text-white shadow-sm"
                  style={{ background: 'linear-gradient(135deg, #F5C842 0%, #F59E0B 100%)' }}
                >
                  {getIniciais(u.nome)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[#111] font-semibold text-sm">
                      {u.nome}
                      {u.id === perfil.id && <span className="ml-1 text-[#9CA3AF] text-[11px] font-normal">(você)</span>}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold capitalize ${perfilBadge[u.perfil]}`}>{u.perfil}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${u.ativo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] mt-1 truncate">{u.email || '—'}</p>
                  <p className="text-xs text-[#374151] mt-0.5">
                    🏬 {ehPerfilTodasLojas(u.perfil)
                      ? 'Todas as lojas'
                      : (u.lojas_acesso?.length ? u.lojas_acesso : [u.loja_id]).map(id => nomeLoja(id)).join(', ')}
                  </p>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    Acesso: {(u.modulos_permitidos ?? []).length ? (u.modulos_permitidos ?? []).map(rotuloModulo).join(', ') : '—'}
                  </p>
                </div>
                <div className="shrink-0">{renderAcoes(u)}</div>
              </li>
            ))}
          </ul>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB]">
                  {[
                    { label: 'Usuário' },
                    { label: 'E-mail', cls: 'hidden sm:table-cell' },
                    { label: 'Perfil' },
                    { label: 'Lojas' },
                    { label: 'Módulos', cls: 'hidden md:table-cell' },
                    { label: 'Status' },
                    { label: 'Criado', cls: 'hidden md:table-cell' },
                    { label: 'Ações' },
                  ].map(({ label, cls }) => (
                    <th key={label} className={`text-left px-4 py-3 text-[#9CA3AF] font-semibold text-xs uppercase tracking-wider whitespace-nowrap ${cls ?? ''}`}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {usuarios.map(u => (
                  <tr key={u.id} className="hover:bg-[#FAFAFA] transition-colors">

                    {/* Avatar + nome */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 text-white shadow-sm"
                          style={{ background: 'linear-gradient(135deg, #F5C842 0%, #F59E0B 100%)' }}
                        >
                          {getIniciais(u.nome)}
                        </div>
                        <span className="text-[#111] font-medium whitespace-nowrap">
                          {u.nome}
                          {u.id === perfil.id && (
                            <span className="ml-1.5 text-[#9CA3AF] text-xs font-normal">(você)</span>
                          )}
                        </span>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-4 py-3 text-[#6B7280] text-xs hidden sm:table-cell">{u.email || '—'}</td>

                    {/* Perfil */}
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full border font-semibold capitalize ${perfilBadge[u.perfil]}`}>
                        {u.perfil}
                      </span>
                    </td>

                    {/* Lojas com acesso (★ = loja padrão) */}
                    <td className="px-4 py-3 text-[#6B7280] text-sm">
                      {ehPerfilTodasLojas(u.perfil) ? (
                        <span className="whitespace-nowrap">Todas as lojas</span>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          {(u.lojas_acesso?.length ? u.lojas_acesso : [u.loja_id]).map(id => (
                            <span key={id} className="whitespace-nowrap">
                              {nomeLoja(id)}
                              {id === u.loja_id && (u.lojas_acesso?.length ?? 0) > 1 && (
                                <span className="ml-1 text-[#F59E0B]" title="Loja padrão">★</span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Módulos */}
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(u.modulos_permitidos ?? []).length === 0 ? (
                          <span className="text-[#9CA3AF] text-xs">—</span>
                        ) : (
                          (u.modulos_permitidos ?? []).map(m => (
                            <span
                              key={m}
                              className={`text-[10px] px-1.5 py-0.5 rounded-md border font-medium ${MODULO_COR[m as Modulo] ?? 'bg-gray-50 text-gray-600 border-gray-200'}`}
                            >
                              {rotuloModulo(m)}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${u.ativo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {u.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>

                    {/* Criado */}
                    <td className="px-4 py-3 text-[#9CA3AF] text-xs whitespace-nowrap hidden md:table-cell">
                      {new Date(u.created_at).toLocaleDateString('pt-BR')}
                    </td>

                    {/* Ações */}
                    <td className="px-4 py-3">
                      {renderAcoes(u)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* ── Modal Criar ───────────────────────────────────────────────────────── */}
      <Modal open={modal === 'criar'} onClose={fecharModal} maxWidth="sm:max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] sticky top-0 bg-white rounded-t-2xl">
          <h2 className="text-[#111] font-bold text-base">Criar usuário</h2>
          <button onClick={fecharModal} className="text-[#9CA3AF] hover:text-[#111] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleCriar} className="p-6 space-y-4">
          <div>
            <label className={labelCls}>Nome completo</label>
            <input required value={nomeNovo} onChange={e => setNomeNovo(e.target.value)} className={inputCls} placeholder="João da Silva" />
          </div>
          <div>
            <label className={labelCls}>E-mail</label>
            <input required type="email" value={emailNovo} onChange={e => setEmailNovo(e.target.value)} className={inputCls} placeholder="joao@email.com" />
          </div>
          <div>
            <label className={labelCls}>Senha inicial</label>
            <div className="flex gap-2">
              <input
                required
                value={senhaNova}
                onChange={e => setSenhaNova(e.target.value)}
                className={inputCls}
                placeholder="Senha"
              />
              <button
                type="button"
                onClick={() => setSenhaNova(gerarSenha())}
                className="shrink-0 px-3 py-2 rounded-xl border border-[#E5E7EB] text-[#6B7280] text-xs font-medium hover:text-[#111] hover:border-[#D1D5DB] transition-colors whitespace-nowrap"
              >
                Gerar
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Perfil</label>
              <select
                value={perfilNovo}
                onChange={e => handlePerfilCriarChange(e.target.value as Perfil)}
                className={selectCls}
              >
                {perfisPermitidos.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
              </select>
            </div>
          </div>
          <CampoLojas
            perfilAlvo={perfilNovo}
            lojas={lojas}
            lojasPadraoPermitidas={lojasPadraoPermitidas}
            marcadas={lojasNovas}
            onMarcadas={setLojasNovas}
            padrao={lojaIdNova}
            onPadrao={setLojaIdNova}
          />
          <div>
            <label className={labelCls}>Módulos permitidos</label>
            <p className="text-[#9CA3AF] text-xs mb-2">Sugeridos pelo perfil — ajuste se necessário.</p>
            <ModulosCheckbox value={modulosNovos} onChange={setModulosNovos} />
          </div>

          {criandoErro && <p className="text-red-600 text-sm">{criandoErro}</p>}

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={criandoLoad}
              className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#92400E] bg-[#FEF9C3] border border-[#F5C842] hover:bg-[#FEF08A] transition-colors disabled:opacity-50"
            >
              {criandoLoad ? 'Criando...' : 'Criar usuário'}
            </button>
            <button
              type="button"
              onClick={fecharModal}
              className="px-4 py-2.5 rounded-xl text-sm text-[#6B7280] hover:text-[#111] border border-[#E5E7EB] hover:border-[#D1D5DB] transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Modal Editar ──────────────────────────────────────────────────────── */}
      <Modal open={modal === 'editar' && !!editandoUsuario} onClose={fecharModal} maxWidth="sm:max-w-lg">
        {editandoUsuario && (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] sticky top-0 bg-white rounded-t-2xl">
              <h2 className="text-[#111] font-bold text-base">Editar usuário</h2>
              <button onClick={fecharModal} className="text-[#9CA3AF] hover:text-[#111] transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleEditar} className="p-6 space-y-4">
              <div>
                <label className={labelCls}>Nome</label>
                <input required value={nomeEdit} onChange={e => setNomeEdit(e.target.value)} className={inputCls} />
              </div>
              <p className="text-[#9CA3AF] text-xs -mt-2">E-mail não pode ser editado ({editandoUsuario.email})</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Perfil</label>
                  <select
                    value={perfilEdit}
                    onChange={e => handlePerfilEditarChange(e.target.value as Perfil)}
                    className={selectCls}
                  >
                    {/* Alvo com perfil fora da lista (ex.: admin aberto por um diretor): mantém
                        a opção atual visível para o select não mostrar valor errado — o
                        servidor recusa a gravação se não for permitida. */}
                    {(perfisPermitidos.includes(perfilEdit) ? perfisPermitidos : [...perfisPermitidos, perfilEdit])
                      .map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                  </select>
                </div>
              </div>
              <CampoLojas
                perfilAlvo={perfilEdit}
                lojas={lojas}
                lojasPadraoPermitidas={
                  // Mantém a loja padrão atual visível mesmo fora do alcance do
                  // gestor (o servidor recusa se não for permitido).
                  lojasPadraoPermitidas.some(l => l.id === lojaIdEdit)
                    ? lojasPadraoPermitidas
                    : [...lojasPadraoPermitidas, ...lojas.filter(l => l.id === lojaIdEdit)]
                }
                marcadas={lojasEdit}
                onMarcadas={setLojasEdit}
                padrao={lojaIdEdit}
                onPadrao={setLojaIdEdit}
              />
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
                <input
                  type="checkbox"
                  id="ativoEdit"
                  checked={ativoEdit}
                  onChange={e => setAtivoEdit(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#F5C842]"
                />
                <label htmlFor="ativoEdit" className="text-[#111] text-sm font-medium cursor-pointer">Usuário ativo</label>
              </div>
              <div>
                <label className={labelCls}>Módulos permitidos</label>
                <p className="text-[#9CA3AF] text-xs mb-2">Ao mudar o perfil, os módulos são sugeridos automaticamente.</p>
                <ModulosCheckbox value={modulosEdit} onChange={setModulosEdit} />
              </div>

              {editandoErro && <p className="text-red-600 text-sm">{editandoErro}</p>}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={editandoLoad}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#92400E] bg-[#FEF9C3] border border-[#F5C842] hover:bg-[#FEF08A] transition-colors disabled:opacity-50"
                >
                  {editandoLoad ? 'Salvando...' : 'Salvar'}
                </button>
                <button
                  type="button"
                  onClick={fecharModal}
                  className="px-4 py-2.5 rounded-xl text-sm text-[#6B7280] hover:text-[#111] border border-[#E5E7EB] hover:border-[#D1D5DB] transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>

    </div>
  )
}
