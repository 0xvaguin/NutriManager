'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calculator, Menu, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

const PAGE_TITLES: Array<{ match: string; title: string; subtitle: string }> = [
  {
    match: '/dashboard',
    title: 'Visão geral',
    subtitle: 'Resumo do consultório e atendimentos recentes.',
  },
  {
    match: '/pacientes/novo',
    title: 'Novo paciente',
    subtitle: 'Cadastro clínico e primeira avaliação antropométrica.',
  },
  {
    match: '/pacientes',
    title: 'Pacientes',
    subtitle: 'Prontuários, avaliações e planos vinculados.',
  },
  {
    match: '/planos/novo',
    title: 'Novo plano alimentar',
    subtitle: 'Defina paciente, vigência e metas nutricionais.',
  },
  {
    match: '/planos',
    title: 'Planos alimentares',
    subtitle: 'Cardápios com Tabela TACO, duplicação e entrega ao paciente.',
  },
  {
    match: '/calculadora',
    title: 'Calculadora',
    subtitle: 'Mifflin-St Jeor, Harris-Benedict e conversão TACO.',
  },
  {
    match: '/configuracoes',
    title: 'Configurações',
    subtitle: 'Identidade profissional, CRN e fórmula padrão.',
  },
]

function resolveTitle(pathname: string) {
  const exact = PAGE_TITLES.find((item) => item.match === pathname)
  if (exact) return exact

  if (/^\/pacientes\/[^/]+\/editar\/?$/.test(pathname)) {
    return {
      title: 'Editar paciente',
      subtitle: 'Dados cadastrais, objetivo, restrições e alergias.',
    }
  }

  if (/^\/pacientes\/[^/]+\/?$/.test(pathname)) {
    return {
      title: 'Prontuário do paciente',
      subtitle: 'Avaliações antropométricas, metas e planos alimentares.',
    }
  }

  const nested = [...PAGE_TITLES]
    .sort((a, b) => b.match.length - a.match.length)
    .find((item) => pathname.startsWith(`${item.match}/`))

  return (
    nested ?? {
      title: 'Painel clínico',
      subtitle: 'Gestão nutricional @nutri.sabrinasander.',
    }
  )
}

interface HeaderProps {
  onOpenMenu: () => void
}

export function Header({ onOpenMenu }: HeaderProps) {
  const pathname = usePathname()
  const { title, subtitle } = resolveTitle(pathname)

  return (
    <header className="nutri-glass-chrome nutri-scroll-edge sticky top-0 z-30 border-b border-nutri-border/70">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-nutri-border bg-nutri-card text-nutri-text transition-[transform,border-color] duration-150 nutri-spring hover:border-nutri-secondary active:scale-[0.98] lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold tracking-[-0.02em] text-nutri-text sm:text-xl">
            {title}
          </h1>
          <p className="hidden truncate text-xs text-nutri-muted sm:block">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link href="/calculadora" className="hidden sm:block">
            <Button variant="ghost" size="sm" className="gap-2">
              <Calculator className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              Calculadora
            </Button>
          </Link>

          <Link href="/pacientes/novo">
            <Button size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              <span className="hidden sm:inline">Novo paciente</span>
              <span className="sm:hidden">Novo</span>
            </Button>
          </Link>
        </div>
      </div>
    </header>
  )
}
