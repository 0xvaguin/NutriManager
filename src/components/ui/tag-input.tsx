'use client'

import { useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from './input'

interface TagInputProps {
  id?: string
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  disabled?: boolean
}

/**
 * Campo de múltiplas etiquetas (restrições alimentares / alergias).
 *
 * Adiciona com Enter ou vírgula, remove com o botão da etiqueta ou Backspace
 * quando o campo de digitação está vazio.
 */
export function TagInput({
  id,
  value,
  onChange,
  placeholder = 'Digite e pressione Enter',
  disabled,
}: TagInputProps) {
  const [draft, setDraft] = useState('')

  function adicionar() {
    const termo = draft.trim().replace(/,$/, '').trim()
    if (!termo) return

    if (!value.some((item) => item.toLowerCase() === termo.toLowerCase())) {
      onChange([...value, termo])
    }

    setDraft('')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      adicionar()
      return
    }

    if (event.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div
      className={cn(
        'rounded-control border border-nutri-border bg-nutri-card px-2 py-2',
        'transition-[border-color,box-shadow] duration-150 nutri-spring focus-within:border-nutri-secondary focus-within:ring-2 focus-within:ring-nutri-secondary/20',
        disabled && 'cursor-not-allowed opacity-70',
      )}
    >
      {value.length > 0 && (
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-nutri-surface px-2.5 py-1 text-xs font-semibold text-nutri-primary ring-1 ring-inset ring-nutri-primary/10"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item !== tag))}
                className="rounded-full p-0.5 transition-transform duration-150 hover:bg-nutri-primary/10 active:scale-[0.92]"
                aria-label={`Remover ${tag}`}
                disabled={disabled}
              >
                <X className="h-3 w-3" strokeWidth={1.75} aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}

      <Input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={adicionar}
        placeholder={placeholder}
        className="h-8 border-0 px-1.5 shadow-none focus:ring-0"
        disabled={disabled}
      />
    </div>
  )
}
