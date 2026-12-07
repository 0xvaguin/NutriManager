import type { SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'h-11 w-full rounded-control border border-nutri-border bg-white px-3.5 pr-8 text-sm text-nutri-text shadow-sm',
        'transition-colors duration-150 hover:border-nutri-secondary/60',
        'focus:border-nutri-secondary focus:outline-none focus:ring-2 focus:ring-nutri-secondary/25',
        'disabled:cursor-not-allowed disabled:bg-nutri-surface disabled:opacity-70',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}
