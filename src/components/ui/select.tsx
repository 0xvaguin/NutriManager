import type { SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'h-11 w-full rounded-control border border-nutri-border bg-nutri-card px-3.5 pr-8 text-sm text-nutri-text',
        'transition-[border-color,box-shadow] duration-150 nutri-spring hover:border-nutri-secondary/60',
        'focus:border-nutri-secondary focus:outline-none focus:ring-2 focus:ring-nutri-secondary/20',
        'disabled:cursor-not-allowed disabled:bg-nutri-surface disabled:opacity-70',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}
