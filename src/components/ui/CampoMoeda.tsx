'use client'

import { forwardRef, useEffect, useRef, useState } from 'react'
import { completarMoeda, formatarMoedaCampo, lerMoeda, mascararMoeda } from '@/lib/moeda'

type Base = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'defaultValue'> & {
  /** Mostra "R$" dentro do campo (padrão: sim). */
  prefixo?: boolean
}

/**
 * Campo de dinheiro com texto: o estado é a string já formatada ("150.000,00").
 * Use lerMoeda() para virar número.
 */
export const InputMoeda = forwardRef<HTMLInputElement, Base & {
  value: string
  onValueChange: (texto: string) => void
}>(function InputMoeda({ value, onValueChange, prefixo = true, className = '', onBlur, placeholder, ...resto }, ref) {
  return (
    <div className="relative">
      {prefixo && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm pointer-events-none">R$</span>
      )}
      <input
        {...resto}
        ref={ref}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        placeholder={placeholder ?? '0,00'}
        onChange={e => onValueChange(mascararMoeda(e.target.value))}
        onBlur={e => { onValueChange(completarMoeda(value)); onBlur?.(e) }}
        className={`${className} ${prefixo ? '!pl-9' : ''}`}
      />
    </div>
  )
})

/** Campo de dinheiro com número (null = vazio). Serve para react-hook-form via Controller. */
export const CampoMoeda = forwardRef<HTMLInputElement, Base & {
  valor: number | null | undefined
  onValor: (valor: number | null) => void
}>(function CampoMoeda({ valor, onValor, onFocus, onBlur, ...resto }, ref) {
  const [texto, setTexto] = useState(() => formatarMoedaCampo(valor))
  const focado = useRef(false)

  // Valor mudou por fora (carregou do banco, outro campo calculou): atualiza o texto.
  useEffect(() => {
    if (!focado.current && lerMoeda(texto) !== (valor ?? null)) setTexto(formatarMoedaCampo(valor))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor])

  return (
    <InputMoeda
      {...resto}
      ref={ref}
      value={texto}
      onFocus={e => { focado.current = true; onFocus?.(e) }}
      onBlur={e => { focado.current = false; onBlur?.(e) }}
      onValueChange={t => { setTexto(t); onValor(lerMoeda(t)) }}
    />
  )
})
