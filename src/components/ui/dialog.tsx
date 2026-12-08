'use client'

import { useEffect, useId, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

export type DialogMaxWidth = 'md' | 'lg' | '2xl' | '4xl'

const maxWidthClasses: Record<DialogMaxWidth, string> = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  '2xl': 'max-w-2xl',
  '4xl': 'max-w-4xl',
}

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  badge?: ReactNode
  maxWidth?: DialogMaxWidth
  disableClose?: boolean
  closeLabel?: string
  footer?: ReactNode
  children: ReactNode
}

/**
 * Diálogo modal compartilhado com scrim translúcido, superfície de conteúdo
 * opaca de alto contraste e fechamento por Escape.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  badge,
  maxWidth = '2xl',
  disableClose = false,
  closeLabel = 'Fechar janela',
  footer,
  children,
}: DialogProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !disableClose) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, disableClose, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-nutri-text/40 p-4 backdrop-blur-xs transition-opacity duration-150 nutri-spring"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget && !disableClose) {
          onClose()
        }
      }}
    >
      <div
        className={cn(
          'flex max-h-[90vh] w-full flex-col overflow-hidden rounded-card border border-nutri-border bg-nutri-card shadow-float overscroll-contain',
          maxWidthClasses[maxWidth],
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-nutri-border/80 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id={titleId}
                className="text-base font-bold tracking-[-0.015em] text-nutri-text"
              >
                {title}
              </h2>
              {badge}
            </div>
            {description ? (
              <p className="mt-0.5 text-xs leading-relaxed text-nutri-muted">
                {description}
              </p>
            ) : null}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={disableClose}
            aria-label={closeLabel}
            className="h-9 w-9 shrink-0"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-nutri-border/80 bg-nutri-bg/70 px-5 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
