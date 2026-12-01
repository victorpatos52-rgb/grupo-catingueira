'use client'

import { useEffect, useRef, useState } from 'react'
import { RotateCw, X } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import {
  PROPORCAO_AJUSTE,
  carregarImagemRemota,
  desenharAjuste,
  enviarFotoAjustada,
  limitarAjuste,
  type AjusteFoto,
} from '@/lib/upload-fotos'

// Janela "Ajustar foto" (Fase B, aprovada em 01/12/2026): arrastar para
// centralizar dentro da moldura 4:3 (formato dos cards do site), zoom e girar.
// A pré-visualização usa a MESMA função de desenho do arquivo salvo.

interface Props {
  aberto: boolean
  url: string | null
  numero: number
  lojaId: string
  onFechar: () => void
  /** Recebe a URL da foto ajustada (arquivo novo). */
  onSalvo: (urlNova: string) => Promise<void> | void
}

const AJUSTE_INICIAL: AjusteFoto = { dx: 0, dy: 0, zoom: 1, rotacao: 0 }

export default function EditorFoto({ aberto, url, numero, lojaId, onFechar, onSalvo }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const molduraRef = useRef<HTMLDivElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [ajuste, setAjuste] = useState<AjusteFoto>(AJUSTE_INICIAL)
  const [carregando, setCarregando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const arrasto = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null)

  // Abre a foto ao abrir a janela.
  useEffect(() => {
    if (!aberto || !url) return
    let cancelado = false
    setImg(null)
    setErro('')
    setAjuste(AJUSTE_INICIAL)
    setCarregando(true)
    carregarImagemRemota(url)
      .then(i => { if (!cancelado) setImg(i) })
      .catch(e => { if (!cancelado) setErro(e instanceof Error ? e.message : 'Não foi possível abrir a foto.') })
      .finally(() => { if (!cancelado) setCarregando(false) })
    return () => { cancelado = true }
  }, [aberto, url])

  // Redesenha a pré-visualização.
  useEffect(() => {
    const canvas = canvasRef.current
    const moldura = molduraRef.current
    if (!canvas || !moldura || !img) return
    const largura = moldura.clientWidth
    const altura = Math.round(largura / PROPORCAO_AJUSTE)
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(largura * dpr)
    canvas.height = Math.round(altura * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    desenharAjuste(ctx, img, canvas.width, canvas.height, ajuste)
  }, [img, ajuste])

  function mudar(parcial: Partial<AjusteFoto>) {
    if (!img) return
    setAjuste(a => limitarAjuste(img, { ...a, ...parcial }))
  }

  function aoPressionar(e: React.PointerEvent) {
    if (!img) return
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    arrasto.current = { x: e.clientX, y: e.clientY, dx: ajuste.dx, dy: ajuste.dy }
  }
  function aoMover(e: React.PointerEvent) {
    const a = arrasto.current
    const moldura = molduraRef.current
    if (!a || !moldura) return
    const largura = moldura.clientWidth
    const altura = largura / PROPORCAO_AJUSTE
    mudar({ dx: a.dx + (e.clientX - a.x) / largura, dy: a.dy + (e.clientY - a.y) / altura })
  }
  function aoSoltar() {
    arrasto.current = null
  }

  async function salvar() {
    if (!img) return
    setSalvando(true)
    setErro('')
    try {
      const nova = await enviarFotoAjustada(lojaId, img, ajuste)
      await onSalvo(nova)
      onFechar()
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : 'Não foi possível salvar o ajuste.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal open={aberto} onClose={salvando ? () => {} : onFechar} maxWidth="sm:max-w-lg">
      <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
        <h2 className="text-[#111827] font-bold text-sm uppercase tracking-wider">Ajustar foto {numero}</h2>
        <button
          type="button"
          onClick={onFechar}
          disabled={salvando}
          aria-label="Fechar"
          className="w-11 h-11 -mr-3 flex items-center justify-center text-[#9CA3AF] hover:text-[#111]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="p-5">
        <div
          ref={molduraRef}
          className="relative w-full rounded-xl overflow-hidden bg-[#111] touch-none select-none cursor-grab active:cursor-grabbing"
          style={{ aspectRatio: '4 / 3' }}
          onPointerDown={aoPressionar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={aoSoltar}
        >
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
          {/* Grade de terços para ajudar a centralizar. */}
          <div
            className="absolute inset-0 pointer-events-none outline outline-2 -outline-offset-2 outline-[#F5C842]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,.45),rgba(255,255,255,.45)),linear-gradient(rgba(255,255,255,.45),rgba(255,255,255,.45)),linear-gradient(rgba(255,255,255,.45),rgba(255,255,255,.45)),linear-gradient(rgba(255,255,255,.45),rgba(255,255,255,.45))',
              backgroundSize: '1px 100%, 1px 100%, 100% 1px, 100% 1px',
              backgroundPosition: '33.33% 0, 66.66% 0, 0 33.33%, 0 66.66%',
              backgroundRepeat: 'no-repeat',
            }}
          />
          {carregando && (
            <div className="absolute inset-0 flex items-center justify-center text-white/80 text-sm">Abrindo foto…</div>
          )}
          {!carregando && img && (
            <span className="absolute left-3 bottom-3 text-[11px] text-white bg-black/55 px-2 py-1 rounded-full pointer-events-none">
              Arraste para centralizar · formato do site (4:3)
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 mt-4">
          <label htmlFor="zoom-foto" className="text-xs text-[#6B7280] w-11 shrink-0">Zoom</label>
          <input
            id="zoom-foto"
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={ajuste.zoom}
            disabled={!img || salvando}
            onChange={e => mudar({ zoom: Number(e.target.value) })}
            className="flex-1 accent-[#F5C842] h-11"
          />
          <button
            type="button"
            disabled={!img || salvando}
            onClick={() => mudar({ rotacao: (ajuste.rotacao + 90) % 360, dx: 0, dy: 0 })}
            className="min-h-[44px] px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#374151] inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" /> Girar
          </button>
        </div>

        {erro && <p role="alert" className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{erro}</p>}
        <p className="text-[#9CA3AF] text-xs mt-3">A foto original continua guardada.</p>
      </div>

      <div className="px-5 py-4 border-t border-[#E5E7EB] flex justify-end gap-2">
        <button
          type="button"
          onClick={onFechar}
          disabled={salvando}
          className="min-h-[44px] px-5 rounded-xl border border-[#E5E7EB] text-sm text-[#374151]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => void salvar()}
          disabled={!img || salvando}
          className="min-h-[44px] px-5 rounded-xl text-sm font-bold bg-[#F5C842] text-[#111827] disabled:opacity-50"
        >
          {salvando ? 'Salvando…' : 'Salvar ajuste'}
        </button>
      </div>
    </Modal>
  )
}
