import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type BadgeTone = 'primary' | 'success' | 'alert' | 'error' | 'neutral' | 'ai'

const toneClasses: Record<BadgeTone, string> = {
  primary: 'bg-nutri-surface text-nutri-primary',
  success: 'bg-[#dcfce7] text-[#15803d]',
  alert: 'bg-[#fef3c7] text-[#b45309]',
  error: 'bg-[#fee2e2] text-[#b91c1c]',
  neutral: 'bg-[#f1f5f2] text-nutri-muted',
  ai: 'bg-[#ccfbf1] text-nutri-ai',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  )
}
