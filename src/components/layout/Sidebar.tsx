'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Calculator,
  LayoutDashboard,
  Leaf,
  LogOut,
  Settings,
  UtensilsCrossed,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface NavItem {
  href: string
  label: string
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Visão geral', icon: LayoutDashboard },
  { href: '/pacientes', label: 'Pacientes', icon: Users },
  { href: '/planos', label: 'Planos alimentares', icon: UtensilsCrossed },
  { href: '/calculadora', label: 'Calculadora', icon: Calculator },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
]

const nutriName = process.env.NEXT_PUBLIC_NUTRI_NAME ?? 'Sabrina Sander'
const nutriHandle = process.env.NEXT_PUBLIC_NUTRI_HANDLE ?? '@nutri.sabrinasander'
const nutriCrn = process.env.NEXT_PUBLIC_NUTRI_CRN ?? 'CRN-X 00000'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    if (supabase) {
      await supabase.auth.signOut()
    }
    router.push('/login')
    router.refresh()
  }

  return (
    <>
      {/* Overlay mobile */}
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-nutri-text/30 backdrop-blur-xs transition-opacity duration-150 nutri-spring lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <aside
        className={cn(
          'nutri-glass-sidebar fixed inset-y-0 left-0 z-50 flex w-72 flex-col text-nutri-text transition-transform duration-200 nutri-spring',
          'lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:w-64 lg:translate-x-0 xl:w-68',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Navegação principal"
      >
        <div className="flex items-center justify-between px-5 pt-6 pb-5">
          <Link
            href="/dashboard"
            className="flex min-w-0 items-center gap-3 rounded-xl transition-transform duration-150 active:scale-[0.98]"
            onClick={onClose}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nutri-primary text-white shadow-xs">
              <Leaf className="h-5 w-5" strokeWidth={1.75} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-[-0.02em] text-nutri-text">
                {nutriName}
              </span>
              <span className="block truncate text-[11px] font-medium text-nutri-muted">
                {nutriCrn}
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-nutri-muted transition-colors duration-150 hover:bg-white/70 hover:text-nutri-text active:scale-[0.98] lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pt-1 scrollbar-thin">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`)
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                  'transition-[transform,background-color,color,box-shadow] duration-150 nutri-spring active:scale-[0.98]',
                  active
                    ? 'bg-nutri-card font-semibold text-nutri-primary shadow-xs ring-1 ring-nutri-border/80'
                    : 'text-nutri-text/75 hover:bg-white/60 hover:text-nutri-text',
                )}
              >
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0 transition-colors duration-150',
                    active
                      ? 'text-nutri-primary'
                      : 'text-nutri-muted group-hover:text-nutri-text',
                  )}
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="mt-auto space-y-2 p-3">
          <div className="rounded-xl border border-nutri-border/70 bg-white/75 px-3.5 py-2.5">
            <p className="truncate text-xs font-semibold text-nutri-text">
              {nutriHandle}
            </p>
            <p className="truncate text-[11px] text-nutri-muted">
              Nutrição clínica e comportamental
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-nutri-muted transition-[transform,background-color,color] duration-150 nutri-spring hover:bg-white/65 hover:text-nutri-text active:scale-[0.98]"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
            Sair da conta
          </button>
        </div>
      </aside>
    </>
  )
}
