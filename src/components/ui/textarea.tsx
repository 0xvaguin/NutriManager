import type { TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>

export function Textarea({ className, rows = 3, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(
        'w-full resize-y rounded-control border border-nutri-border bg-nutri-card px-3.5 py-2.5 text-sm leading-relaxed text-nutri-text',
        'placeholder:text-nutri-muted/65',
        'transition-[border-color,box-shadow] duration-150 nutri-spring hover:border-nutri-secondary/60',
        'focus:border-nutri-secondary focus:outline-none focus:ring-2 focus:ring-nutri-secondary/20',
        'disabled:cursor-not-allowed disabled:bg-nutri-surface disabled:opacity-70',
        className,
      )}
      {...props}
    />
  )
}
