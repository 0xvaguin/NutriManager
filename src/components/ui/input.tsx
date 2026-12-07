import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type InputProps = InputHTMLAttributes<HTMLInputElement>

export function Input({ className, type = 'text', ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        'h-11 w-full rounded-control border border-nutri-border bg-white px-3.5 text-sm text-nutri-text shadow-sm',
        'placeholder:text-nutri-muted/60',
        'transition-colors duration-150 hover:border-nutri-secondary/60',
        'focus:border-nutri-secondary focus:outline-none focus:ring-2 focus:ring-nutri-secondary/25',
        'disabled:cursor-not-allowed disabled:bg-nutri-surface disabled:opacity-70',
        className,
      )}
      {...props}
    />
  )
}
