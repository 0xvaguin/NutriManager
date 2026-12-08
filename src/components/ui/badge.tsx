import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type BadgeTone = 'primary' | 'success' | 'alert' | 'error' | 'neutral' | 'ai'

const toneClasses: Record<BadgeTone, string> = {
  primary: 'bg-nutri-surface text-nutri-primary ring-nutri-primary/10',
  success: 'bg-[#e7f6ec] text-[#15803d] ring-[#15803d]/15',
  alert: 'bg-[#fef4db] text-[#9a4a07] ring-[#b45309]/15',
  error: 'bg-[#fde8e8] text-[#b91c1c] ring-[#b91c1c]/15',
  neutral: 'bg-[#f0f3f1] text-nutri-muted ring-nutri-border',
  ai: 'bg-[#e6f7f5] text-nutri-ai ring-nutri-ai/15',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset tabular-nums',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  )
}
