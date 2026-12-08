import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

/** Bloco de carregamento discreto para listas e painéis clínicos. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-lg bg-nutri-surface', className)}
      {...props}
    />
  )
}
