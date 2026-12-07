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
  { href: '/calculadora', label: 'Calculadora clínica', icon: Calculator },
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
          'fixed inset-0 z-40 bg-nutri-text/40 backdrop-blur-sm transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-nutri-primary text-white transition-transform duration-200 ease-out',
          'lg:sticky lg:top-0 lg:z-0 lg:h-screen lg:w-64 lg:translate-x-0 xl:w-72',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Navegação principal"
      >
        <div className="flex items-center justify-between px-5 pt-6 pb-5">
          <Link href="/dashboard" className="flex items-center gap-3" onClick={onClose}>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/15">
              <Leaf className="h-6 w-6 text-nutri-secondary" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-tight">
                {nutriName}
              </span>
              <span className="block truncate text-[11px] font-medium text-white/65">
                {nutriCrn}
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 scrollbar-thin">
          <p className="px-3 pt-2 pb-2 text-[10px] font-bold tracking-[0.18em] text-white/40 uppercase">
            Clínica
          </p>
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
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-white text-nutri-primary shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white',
                )}
              >
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0',
                    active ? 'text-nutri-primary' : 'text-white/60 group-hover:text-white',
                  )}
                  aria-hidden
                />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t border-white/10 p-3">
          <div className="rounded-xl bg-white/8 px-3 py-3">
            <p className="text-[10px] font-bold tracking-[0.16em] text-white/40 uppercase">
              Perfil
            </p>
            <p className="mt-1 truncate text-sm font-semibold text-white">{nutriHandle}</p>
            <p className="text-[11px] text-white/55">Nutrição clínica e comportamental</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden />
            Sair da conta
          </button>
        </div>
      </aside>
    </>
  )
}
