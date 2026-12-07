'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calculator, Menu, Plus, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

const PAGE_TITLES: Array<{ match: string; title: string; subtitle: string }> = [
  {
    match: '/dashboard',
    title: 'Visão geral',
    subtitle: 'Resumo do seu consultório em tempo real.',
  },
  {
    match: '/pacientes/novo',
    title: 'Novo paciente',
    subtitle: 'Cadastre o paciente e registre a primeira avaliação.',
  },
  {
    match: '/pacientes',
    title: 'Pacientes',
    subtitle: 'Acompanhe prontuários, avaliações e planos.',
  },
  {
    match: '/planos/novo',
    title: 'Novo plano alimentar',
    subtitle: 'Selecione o paciente e a avaliação base.',
  },
  {
    match: '/planos',
    title: 'Planos alimentares',
    subtitle: 'Monte, ajuste e entregue planos personalizados.',
  },
  {
    match: '/calculadora',
    title: 'Calculadora clínica',
    subtitle: 'Compare Mifflin-St Jeor e Harris-Benedict.',
  },
  {
    match: '/configuracoes',
    title: 'Configurações',
    subtitle: 'Dados profissionais, CRN e identidade.',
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
    <header className="sticky top-0 z-30 border-b border-nutri-border bg-nutri-bg/85 backdrop-blur-md">
      <div className="flex items-center gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-nutri-border bg-white text-nutri-text transition-colors hover:border-nutri-secondary lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold tracking-tight text-nutri-text sm:text-xl">
            {title}
          </h1>
          <p className="hidden truncate text-xs text-nutri-muted sm:block">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link href="/calculadora" className="hidden sm:block">
            <Button variant="ghost" size="sm" className="gap-2">
              <Calculator className="h-4 w-4" aria-hidden />
              Calculadora
            </Button>
          </Link>

          <Link href="/pacientes/novo">
            <Button size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Novo paciente</span>
              <span className="sm:hidden">Novo</span>
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-1.5 border-t border-nutri-border/60 px-4 py-1.5 text-[11px] font-medium text-nutri-muted sm:px-6 lg:px-8">
        <Sparkles className="h-3 w-3 text-nutri-ai" aria-hidden />
        <span className="truncate">
          Assistente clínico com IA e Tabela TACO integrados
        </span>
      </div>
    </header>
  )
}
