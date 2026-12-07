import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-nutri-primary text-white shadow-sm hover:bg-nutri-primary-hover active:translate-y-px',
  secondary:
    'bg-nutri-surface text-nutri-primary hover:bg-[#dcefe3] active:translate-y-px',
  outline:
    'border border-nutri-border bg-white text-nutri-text hover:border-nutri-secondary hover:text-nutri-primary',
  ghost: 'text-nutri-muted hover:bg-nutri-surface hover:text-nutri-primary',
  danger: 'bg-nutri-error text-white hover:bg-[#b91c1c] active:translate-y-px',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 px-3 text-sm',
  md: 'h-11 gap-2 px-5 text-sm',
  lg: 'h-12 gap-2 px-6 text-base',
  icon: 'h-10 w-10 shrink-0',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex select-none items-center justify-center rounded-control font-semibold transition-colors duration-150',
        'disabled:pointer-events-none disabled:opacity-55',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  )
}
