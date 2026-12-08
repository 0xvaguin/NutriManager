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
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-nutri-border bg-nutri-bg/70 px-6 py-12 text-center',
        className,
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-nutri-surface text-nutri-primary">
        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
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
