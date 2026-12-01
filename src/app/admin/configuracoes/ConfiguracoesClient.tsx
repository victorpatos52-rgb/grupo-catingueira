'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { createClient } from '@/lib/supabase'
import { enviarImagensConfiguracao } from '@/lib/upload-fotos'
import LandingImage from '@/components/ui/LandingImage'
import { updateLojaSettings } from '@/app/actions'
import { useAdmin } from '@/contexts/AdminContext'
import { SECOES_CATINGUEIRA, SECOES_FELIZARDO, PLACEHOLDER_LANDING_IMG } from '@/lib/landing-images'
import type { Loja } from '@/types'

const schema = z.object({
  nome: z.string().min(1, 'Obrigatório'),
  whatsapp: z.string().min(1, 'Obrigatório'),
  cor_primaria: z.string().min(1, 'Obrigatório'),
  cor_secundaria: z.string().min(1, 'Obrigatório'),
  endereco: z.string().optional(),
  cidade: z.string().optional(),
  estado: z
    .string()
    .optional()
    .refine(v => !v || /^[A-Za-z]{2}$/.test(v.trim()), 'Use a sigla com 2 letras (ex: PB)'),
  // A OLX exige CEP no anúncio (zipcode, string numérica) — guardado só com dígitos.
  cep: z
    .string()
    .optional()
    .refine(v => !v || v.replace(/\D/g, '').length === 8, 'CEP deve ter 8 dígitos'),
  horario: z.string().optional(),
  sobre: z.string().optional(),
  missao: z.string().optional(),
  visao: z.string().optional(),
  instagram: z.string().optional(),
  maps_url: z.string().optional(),
  ficha_pagamento: z.string().max(200).optional(),
  ficha_troca: z.string().max(200).optional(),
  google_site_verification: z.string().max(300).optional(),
  meta_domain_verification: z.string().max(300).optional(),
})

type FormData = z.infer<typeof schema>

// Máscara 00000-000 (aceita colar com ou sem traço/espaços).
function formatarCep(valor: string) {
  const d = valor.replace(/\D/g, '').slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

const inputClass =
  'w-full bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 text-[#111827] text-sm focus:outline-none focus:ring-2 focus:ring-[#F5C842] focus:border-[#F5C842] transition-all placeholder-[#D1D5DB]'
const labelClass = 'block text-[#6B7280] text-xs font-semibold uppercase tracking-wider mb-1.5'

// Favicon: tipos aceitos pelo bucket veiculos-fotos (migration 023), por extensão.
const TIPOS_FAVICON: Record<string, string> = {
  png: 'image/png',
  ico: 'image/x-icon',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}
const TAMANHO_MAXIMO_FAVICON = 10 * 1024 * 1024
const errorClass = 'text-red-600 text-xs mt-1'

function ImagemSlot({
  label,
  url,
  onUpload,
  onRemover,
  uploading,
  accept = 'image/*',
}: {
  label: string
  url: string
  onUpload: (file: File) => void
  onRemover: () => void
  uploading: boolean
  accept?: string
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const temImagem = !!url

  return (
    <div>
      <label className={labelClass}>{label}</label>
      <div className="flex items-center gap-4">
        <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-[#F9FAFB] border border-[#E5E7EB] shrink-0">
          <LandingImage
            src={url || PLACEHOLDER_LANDING_IMG}
            alt={label}
            fill
            className="object-cover"
            sizes="128px"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#374151] hover:border-[#F5C842] transition-colors disabled:opacity-50 text-left"
          >
            {uploading ? 'Enviando...' : temImagem ? 'Trocar imagem' : 'Enviar imagem'}
          </button>
          {temImagem && (
            <button
              type="button"
              onClick={onRemover}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors text-left"
            >
              Remover
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0]
            if (file) onUpload(file)
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}

function GaleriaFotoItem({ url, onRemover }: { url: string; onRemover: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: url })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      // touch-none evita competir com o scroll nativo em touch (mesmo motivo
      // do Kanban do CRM e da aba de Fotos do veículo).
      className={`relative aspect-square rounded-lg overflow-hidden bg-[#F9FAFB] border-2 cursor-grab active:cursor-grabbing touch-none transition-opacity ${
        isDragging ? 'opacity-40 border-[#F5C842]' : 'border-[#E5E7EB]'
      }`}
    >
      <LandingImage src={url} alt="" fill className="object-cover" sizes="120px" />
      <button
        type="button"
        onClick={onRemover}
        className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-[10px] hover:opacity-100 transition-opacity"
      >
        ×
      </button>
    </div>
  )
}

export default function ConfiguracoesClient() {
  const { loja } = useAdmin()

  if (!loja) {
    return <p className="p-6 text-[#6B7280] text-sm">Nenhuma loja selecionada.</p>
  }

  return <ConfiguracoesForm key={loja.id} loja={loja} />
}

function ConfiguracoesForm({ loja }: { loja: Loja }) {
  const isFelizardo = (loja.dominio ?? loja.nome ?? '').toLowerCase().includes('felizardo')
  const secoesDef = isFelizardo ? SECOES_FELIZARDO : SECOES_CATINGUEIRA

  const [faviconUrl, setFaviconUrl] = useState(loja.favicon_url ?? '')
  const [heroUrl, setHeroUrl] = useState(loja.imagens_landing?.hero ?? '')
  const [secoesUrls, setSecoesUrls] = useState<Record<string, string>>(loja.imagens_landing?.secoes ?? {})
  const [galeriaUrls, setGaleriaUrls] = useState<string[]>(loja.imagens_landing?.galeria ?? [])
  const [uploadingChave, setUploadingChave] = useState<string | null>(null)
  const [uploadingGaleria, setUploadingGaleria] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [salvoOk, setSalvoOk] = useState(false)
  const [erro, setErro] = useState('')

  // Guarda síncrona contra duplo submit — além do `disabled` do botão (que já
  // cobre clique repetido), uma ref é imune a qualquer atraso de re-render do
  // React entre cliques e não depende do navegador respeitar `disabled` no
  // Enter dentro de um input de texto.
  const enviandoRef = useRef(false)
  const galeriaInputRef = useRef<HTMLInputElement>(null)
  const sensoresGaleria = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    getValues,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      nome: loja.nome ?? '',
      whatsapp: loja.whatsapp ?? '',
      cor_primaria: loja.cor_primaria ?? '#F5C842',
      cor_secundaria: loja.cor_secundaria ?? '#1C1C1C',
      endereco: loja.endereco ?? '',
      cidade: loja.cidade ?? '',
      estado: loja.estado ?? '',
      cep: formatarCep(loja.cep ?? ''),
      horario: loja.horario ?? '',
      sobre: loja.sobre ?? '',
      missao: loja.missao ?? '',
      visao: loja.visao ?? '',
      instagram: loja.instagram ?? '',
      maps_url: loja.maps_url ?? '',
      ficha_pagamento: loja.ficha_pagamento ?? 'À vista, Pix, financiamento e consórcio',
      ficha_troca: loja.ficha_troca ?? 'Carro e moto',
      google_site_verification: loja.google_site_verification ?? '',
      meta_domain_verification: loja.meta_domain_verification ?? '',
    },
  })

  // ── Alterações não salvas (Fase E) ──────────────────────────────────────
  // Barra "Salvar alterações" fixa embaixo quando algo mudou, com Desfazer, e
  // aviso ao sair da tela sem salvar (antes o único botão ficava no fim da
  // página, depois da galeria).
  const imagensSalvas = useRef({
    favicon: loja.favicon_url ?? '',
    hero: loja.imagens_landing?.hero ?? '',
    secoes: JSON.stringify(loja.imagens_landing?.secoes ?? {}),
    galeria: JSON.stringify(loja.imagens_landing?.galeria ?? []),
  })
  const imagensMudaram =
    faviconUrl !== imagensSalvas.current.favicon ||
    heroUrl !== imagensSalvas.current.hero ||
    JSON.stringify(secoesUrls) !== imagensSalvas.current.secoes ||
    JSON.stringify(galeriaUrls) !== imagensSalvas.current.galeria
  const temAlteracao = isDirty || imagensMudaram

  function desfazer() {
    reset()
    setFaviconUrl(imagensSalvas.current.favicon)
    setHeroUrl(imagensSalvas.current.hero)
    setSecoesUrls(JSON.parse(imagensSalvas.current.secoes))
    setGaleriaUrls(JSON.parse(imagensSalvas.current.galeria))
    setErro('')
  }

  useEffect(() => {
    if (!temAlteracao) return
    const aoFechar = (e: BeforeUnloadEvent) => { e.preventDefault() }
    // Links internos do painel (menu, barra de baixo): pergunta antes de sair.
    const aoClicar = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || a.href.includes('#')) return
      if (!window.confirm('Você alterou as configurações e não salvou. Sair mesmo assim?')) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', aoFechar)
    document.addEventListener('click', aoClicar, true)
    return () => {
      window.removeEventListener('beforeunload', aoFechar)
      document.removeEventListener('click', aoClicar, true)
    }
  }, [temAlteracao])

  // Favicon sobe como está (precisa manter transparência/PNG). As imagens da
  // home (hero/seções/galeria) passam pela mesma compressão das fotos de
  // veículo (lib/upload-fotos) — antes subiam cruas, com vários MB.
  async function uploadImagem(chave: string, file: File, aplicar: (url: string) => void) {
    setUploadingChave(chave)
    setErro('')
    try {
      if (chave === 'favicon') {
        // Mesmos tipos aceitos pelo bucket (migration 023). SVG fica de fora
        // de propósito: em bucket público ele pode carregar script.
        const ext = (file.name.split('.').pop() ?? '').toLowerCase()
        const tipoPorExtensao = TIPOS_FAVICON[ext]
        if (!tipoPorExtensao) {
          setErro('O ícone precisa ser PNG, ICO, WEBP ou JPG (SVG e GIF não são aceitos).')
          return
        }
        if (file.size > TAMANHO_MAXIMO_FAVICON) {
          setErro('O ícone precisa ter no máximo 10 MB.')
          return
        }
        // Alguns sistemas mandam .ico com tipo vazio ou genérico: usa o tipo
        // pela extensão quando o do arquivo não estiver na lista do bucket.
        const contentType = Object.values(TIPOS_FAVICON).includes(file.type) || file.type === 'image/vnd.microsoft.icon'
          ? file.type
          : tipoPorExtensao
        const supabase = createClient()
        const nome = `configuracoes/${loja.id}/${chave}-${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`
        const { error } = await supabase.storage.from('veiculos-fotos').upload(nome, file, { upsert: false, contentType })
        if (error) {
          setErro(`Erro ao enviar imagem: ${error.message}`)
        } else {
          aplicar(supabase.storage.from('veiculos-fotos').getPublicUrl(nome).data.publicUrl)
        }
        return
      }

      const { urls, erros } = await enviarImagensConfiguracao(loja.id, chave, [file])
      if (erros.length > 0) setErro(`Erro ao enviar imagem: ${erros[0].mensagem}`)
      if (urls[0]) aplicar(urls[0])
    } finally {
      setUploadingChave(null)
    }
  }

  async function uploadGaleria(files: File[]) {
    setUploadingGaleria(true)
    setErro('')
    try {
      const { urls, erros } = await enviarImagensConfiguracao(loja.id, 'galeria', files)
      if (erros.length > 0) {
        setErro(`Erro ao enviar ${erros.length === 1 ? 'imagem' : `${erros.length} imagens`}: ${erros.map(e => `${e.arquivo} — ${e.mensagem}`).join('; ')}`)
      }
      setGaleriaUrls(prev => [...prev, ...urls])
    } finally {
      setUploadingGaleria(false)
    }
  }

  function removerGaleriaFoto(index: number) {
    setGaleriaUrls(prev => prev.filter((_, i) => i !== index))
  }

  function onGaleriaDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    setGaleriaUrls(prev => {
      const fromIndex = prev.indexOf(active.id as string)
      const toIndex = prev.indexOf(over.id as string)
      if (fromIndex === -1 || toIndex === -1) return prev
      return arrayMove(prev, fromIndex, toIndex)
    })
  }

  async function onSubmit(data: FormData) {
    if (enviandoRef.current) return
    enviandoRef.current = true
    setSalvando(true)
    setSalvoOk(false)
    setErro('')
    try {
      await updateLojaSettings(loja.id, {
        nome: data.nome,
        whatsapp: data.whatsapp,
        cor_primaria: data.cor_primaria,
        cor_secundaria: data.cor_secundaria,
        endereco: data.endereco || null,
        cidade: data.cidade?.trim() || null,
        estado: data.estado?.trim().toUpperCase() || null,
        cep: data.cep?.replace(/\D/g, '') || null,
        horario: data.horario || null,
        sobre: data.sobre || null,
        missao: data.missao || null,
        visao: data.visao || null,
        instagram: data.instagram || null,
        maps_url: data.maps_url || null,
        ficha_pagamento: data.ficha_pagamento?.trim() || null,
        ficha_troca: data.ficha_troca?.trim() || null,
        google_site_verification: data.google_site_verification?.trim() || null,
        meta_domain_verification: data.meta_domain_verification?.trim() || null,
        imagens_landing: { hero: heroUrl || null, secoes: secoesUrls, galeria: galeriaUrls },
        favicon_url: faviconUrl || null,
      })
      setSalvoOk(true)
      // Novo ponto de partida: o que acabou de ser salvo.
      reset(getValues())
      imagensSalvas.current = {
        favicon: faviconUrl,
        hero: heroUrl,
        secoes: JSON.stringify(secoesUrls),
        galeria: JSON.stringify(galeriaUrls),
      }
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar configurações')
    } finally {
      setSalvando(false)
      enviandoRef.current = false
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-3xl">
      {/* Dados da loja */}
      <div id="cfg-dados" className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm scroll-mt-20">
        <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider mb-4">Dados da loja</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Nome *</label>
            <input {...register('nome')} className={inputClass} />
            {errors.nome && <p className={errorClass}>{errors.nome.message}</p>}
          </div>
          <div>
            <label className={labelClass}>WhatsApp *</label>
            <input {...register('whatsapp')} className={inputClass} placeholder="83999999999" />
            {errors.whatsapp && <p className={errorClass}>{errors.whatsapp.message}</p>}
          </div>
          <div>
            <label className={labelClass}>Cor primária *</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={watch('cor_primaria') || '#000000'}
                onChange={e => setValue('cor_primaria', e.target.value, { shouldDirty: true })}
                className="w-10 h-10 rounded-lg border border-[#E5E7EB] shrink-0"
              />
              <input {...register('cor_primaria')} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Cor secundária *</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={watch('cor_secundaria') || '#000000'}
                onChange={e => setValue('cor_secundaria', e.target.value, { shouldDirty: true })}
                className="w-10 h-10 rounded-lg border border-[#E5E7EB] shrink-0"
              />
              <input {...register('cor_secundaria')} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>CEP</label>
            <input
              {...register('cep', {
                onChange: e => setValue('cep', formatarCep(e.target.value), { shouldDirty: true }),
              })}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={9}
              className={inputClass}
              placeholder="58000-000"
            />
            {errors.cep && <p className={errorClass}>{errors.cep.message}</p>}
          </div>
          <div>
            <label className={labelClass}>Cidade</label>
            <input {...register('cidade')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>UF</label>
            <input {...register('estado')} maxLength={2} className={`${inputClass} uppercase`} placeholder="PB" />
            {errors.estado && <p className={errorClass}>{errors.estado.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Endereço</label>
            <input {...register('endereco')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Horário</label>
            <input {...register('horario')} className={inputClass} placeholder="Seg a Sex: 8h às 18h | Sáb: 8h às 13h" />
          </div>
          <div>
            <label className={labelClass}>Instagram</label>
            <input {...register('instagram')} className={inputClass} placeholder="@usuario" />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Link do Google Maps</label>
            <input {...register('maps_url')} className={inputClass} />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className={labelClass}>Sobre</label>
            <textarea {...register('sobre')} rows={3} className={`${inputClass} resize-none`} />
          </div>
          <div>
            <label className={labelClass}>Missão</label>
            <textarea {...register('missao')} rows={2} className={`${inputClass} resize-none`} />
          </div>
          <div>
            <label className={labelClass}>Visão</label>
            <textarea {...register('visao')} rows={2} className={`${inputClass} resize-none`} />
          </div>
        </div>
      </div>

      {/* Google e Meta */}
      <div id="cfg-google" className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm scroll-mt-20">
        <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider mb-1">Google e Meta (verificação do site)</h2>
        <p className="text-[#9CA3AF] text-xs mb-4">
          Cole aqui o código (ou a tag &lt;meta&gt; inteira) que o Google Search Console e o Meta Business pedem para confirmar que o site é seu.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Google Search Console</label>
            <input {...register('google_site_verification')} className={inputClass} placeholder='<meta name="google-site-verification" ...>' />
          </div>
          <div>
            <label className={labelClass}>Meta / Facebook (verificação de domínio)</label>
            <input {...register('meta_domain_verification')} className={inputClass} placeholder='<meta name="facebook-domain-verification" ...>' />
          </div>
        </div>
      </div>

      {/* Textos da ficha impressa */}
      <div id="cfg-ficha" className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm scroll-mt-20">
        <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider mb-1">Ficha impressa do veículo</h2>
        <p className="text-[#9CA3AF] text-xs mb-4">Textos que saem na ficha de todos os carros desta loja.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Forma de pagamento</label>
            <input {...register('ficha_pagamento')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Troca em veículo</label>
            <input {...register('ficha_troca')} className={inputClass} />
          </div>
        </div>
      </div>

      {/* Favicon */}
      <div id="cfg-favicon" className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm scroll-mt-20">
        <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider mb-1">Favicon</h2>
        <p className="text-[#9CA3AF] text-xs mb-4">
          Ícone exibido na aba do navegador. Enquanto vazio, o logo da loja é usado no lugar (e o logo padrão, se nenhum dos dois estiver definido).
        </p>
        <ImagemSlot
          label="Ícone do site"
          url={faviconUrl}
          uploading={uploadingChave === 'favicon'}
          onUpload={file => uploadImagem('favicon', file, setFaviconUrl)}
          accept=".png,.ico,.webp,.jpg,.jpeg,image/png,image/x-icon,image/vnd.microsoft.icon,image/webp,image/jpeg"
          onRemover={() => setFaviconUrl('')}
        />
      </div>

      {/* Imagens da landing page */}
      <div id="cfg-imagens" className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm scroll-mt-20">
        <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider mb-1">Imagens da landing page</h2>
        <p className="text-[#9CA3AF] text-xs mb-4">
          Imagens usadas na home pública. Enquanto um slot estiver vazio, um placeholder genérico é exibido no lugar.
        </p>
        <div className="space-y-5">
          <ImagemSlot
            label="Imagem de fundo do hero"
            url={heroUrl}
            uploading={uploadingChave === 'hero'}
            onUpload={file => uploadImagem('hero', file, setHeroUrl)}
            onRemover={() => setHeroUrl('')}
          />
          {secoesDef.map(({ chave, label }) => (
            <ImagemSlot
              key={chave}
              label={label}
              url={secoesUrls[chave] ?? ''}
              uploading={uploadingChave === chave}
              onUpload={file => uploadImagem(chave, file, url => setSecoesUrls(prev => ({ ...prev, [chave]: url })))}
              onRemover={() => setSecoesUrls(prev => {
                const next = { ...prev }
                delete next[chave]
                return next
              })}
            />
          ))}
        </div>
      </div>

      {/* Galeria da loja */}
      <div id="cfg-galeria" className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm scroll-mt-20">
        <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider mb-1">Galeria da loja</h2>
        <p className="text-[#9CA3AF] text-xs mb-4">
          Fotos livres (showroom, fachada, equipe etc.) exibidas numa faixa no final da home pública. Arraste para reordenar. Vazia, a seção some do site — sem placeholder.
        </p>
        <DndContext sensors={sensoresGaleria} collisionDetection={closestCenter} onDragEnd={onGaleriaDragEnd}>
          <SortableContext items={galeriaUrls} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {galeriaUrls.map((url, i) => (
                <GaleriaFotoItem key={url} url={url} onRemover={() => removerGaleriaFoto(i)} />
              ))}
              <button
                type="button"
                onClick={() => galeriaInputRef.current?.click()}
                disabled={uploadingGaleria}
                className="aspect-square rounded-lg border-2 border-dashed border-[#E5E7EB] hover:border-[#F5C842] bg-[#F9FAFB] flex flex-col items-center justify-center gap-1 transition-colors disabled:opacity-50"
              >
                {uploadingGaleria ? (
                  <span className="text-[#9CA3AF] text-xs">Enviando...</span>
                ) : (
                  <>
                    <svg className="w-6 h-6 text-[#D1D5DB]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="text-[#9CA3AF] text-[10px]">Adicionar</span>
                  </>
                )}
              </button>
            </div>
          </SortableContext>
        </DndContext>
        <input
          ref={galeriaInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={e => {
            // Copia antes de zerar o value (permite reescolher o mesmo arquivo).
            const arquivos = Array.from(e.target.files ?? [])
            e.target.value = ''
            if (arquivos.length > 0) void uploadGaleria(arquivos)
          }}
        />
      </div>

      {erro && (
        <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-3">{erro}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={salvando || uploadingChave !== null || uploadingGaleria}
          className="px-8 py-2.5 rounded-xl font-bold text-sm text-[#111827] bg-[#F5C842] hover:brightness-90 transition-all disabled:opacity-50"
        >
          {salvando ? 'Salvando...' : 'Salvar alterações'}
        </button>
        {salvoOk && !salvando && !temAlteracao && (
          <span className="text-green-600 text-sm font-medium">✓ Salvo</span>
        )}
      </div>

      {temAlteracao && (
        <div
          className="fixed left-0 right-0 md:left-64 z-30 bg-[#111] text-white shadow-[0_-4px_12px_rgba(0,0,0,0.15)]"
          style={{ bottom: 'var(--barra-baixo, 0px)' }}
        >
          <div className="max-w-3xl px-4 md:px-8 py-2.5 flex items-center justify-between gap-3">
            <p className="text-xs leading-tight">
              Você alterou as configurações
              <span className="block text-[#9CA3AF] text-[11px]">ainda não salvas</span>
            </p>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={desfazer}
                disabled={salvando}
                className="min-h-[40px] px-3 rounded-lg border border-[#4B5563] text-xs font-medium disabled:opacity-50"
              >
                Desfazer
              </button>
              <button
                type="submit"
                disabled={salvando || uploadingChave !== null || uploadingGaleria}
                className="min-h-[40px] px-4 rounded-lg bg-[#F5C842] text-[#111] text-xs font-extrabold disabled:opacity-50"
              >
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}
