import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: {
    href: string
    label: string
  }
  className?: string
}

/** Estado vazio reutilizável para listas, prontuários e indicadores. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-nutri-border bg-nutri-bg/60 px-6 py-12 text-center',
        className,
      )}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-nutri-surface text-nutri-primary">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <p className="mt-4 text-sm font-semibold text-nutri-text">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-nutri-muted">
        {description}
      </p>
      {action && (
        <Link href={action.href} className="mt-4">
          <Button size="sm">{action.label}</Button>
        </Link>
      )}
    </div>
  )
}
