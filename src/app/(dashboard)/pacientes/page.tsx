import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ChevronRight,
  Filter,
  Plus,
  Search,
  Target,
  Users,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { EnvNotice } from '@/components/layout/EnvNotice'
import { LABELS_OBJETIVO } from '@/lib/nutrition/calculations'
import {
  listarPacientes,
  type PacienteComUltimaAvaliacao,
} from '@/lib/pacientes/data'
import { createClient } from '@/lib/supabase/server'
import {
  calculateAge,
  formatDate,
  formatInteger,
  formatNumber,
  getInitials,
} from '@/lib/utils'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Pacientes',
}

interface PacientesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function primeiroValor(valor: string | string[] | undefined): string {
  if (Array.isArray(valor)) return valor[0] ?? ''
  return valor ?? ''
}

export default async function PacientesPage({ searchParams }: PacientesPageProps) {
  const params = await searchParams
  const busca = primeiroValor(params.q).trim()
  const statusParam = primeiroValor(params.status)
  const status =
    statusParam === 'ativo' || statusParam === 'inativo' ? statusParam : undefined

  const supabase = await createClient()

  let pacientes: PacienteComUltimaAvaliacao[] = []
  let erro: string | null = null

  if (supabase) {
    try {
      pacientes = await listarPacientes(supabase, { busca, status })
    } catch (error) {
      console.error('[pacientes]', error)
      erro = 'Não foi possível carregar a lista de pacientes.'
    }
  }

  const temFiltro = Boolean(busca || status)

  return (
    <div className="space-y-5">
      {!supabase && <EnvNotice />}

      {/* Cabeçalho da lista */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-nutri-text sm:text-2xl">
            Prontuários
          </h2>
          <p className="mt-1 text-sm tabular-nums text-nutri-muted">
            {pacientes.length}{' '}
            {pacientes.length === 1 ? 'paciente encontrado' : 'pacientes encontrados'}
            {temFiltro ? ' com os filtros atuais' : ''}.
          </p>
        </div>

        <Link href="/pacientes/novo">
          <Button>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Novo paciente
          </Button>
        </Link>
      </div>

      {erro && (
        <div
          role="alert"
          className="rounded-card border border-nutri-error/25 bg-nutri-error/8 px-4 py-3 text-sm text-nutri-error"
        >
          {erro}
        </div>
      )}

      {/* Filtros */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <form
            action="/pacientes"
            method="get"
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-2">
              <label
                htmlFor="q"
                className="block text-xs font-semibold tracking-wide text-nutri-muted uppercase"
              >
                Buscar
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-nutri-muted/70"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <Input
                  id="q"
                  name="q"
                  defaultValue={busca}
                  placeholder="Nome, e-mail ou telefone"
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2 sm:w-44">
              <label
                htmlFor="status"
                className="block text-xs font-semibold tracking-wide text-nutri-muted uppercase"
              >
                Status
              </label>
              <Select id="status" name="status" defaultValue={status ?? ''}>
                <option value="">Todos</option>
                <option value="ativo">Ativos</option>
                <option value="inativo">Inativos</option>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit">
                <Filter className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                Filtrar
              </Button>
              {temFiltro && (
                <Link href="/pacientes">
                  <Button type="button" variant="ghost">
                    <X className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                    Limpar
                  </Button>
                </Link>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Lista */}
      <Card>
        <CardContent className="p-0">
          {pacientes.length === 0 ? (
            <div className="p-5 sm:p-6">
              <EmptyState
                icon={Users}
                title={
                  temFiltro
                    ? 'Nenhum paciente encontrado'
                    : 'Nenhum paciente cadastrado ainda'
                }
                description={
                  temFiltro
                    ? 'Ajuste a busca ou o filtro de status para encontrar o prontuário.'
                    : 'Cadastre o primeiro paciente para acompanhar avaliações antropométricas, metas calóricas e planos alimentares.'
                }
                action={
                  temFiltro
                    ? { href: '/pacientes', label: 'Limpar filtros' }
                    : { href: '/pacientes/novo', label: 'Cadastrar paciente' }
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-nutri-border/70">
              {pacientes.map((paciente) => (
                <li key={paciente.id}>
                  <Link
                    href={`/pacientes/${paciente.id}`}
                    className="group flex flex-col gap-3 px-4 py-4 transition-[transform,background-color] duration-150 nutri-spring hover:bg-nutri-bg/70 active:scale-[0.995] sm:flex-row sm:items-center sm:px-5"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-nutri-surface text-sm font-bold text-nutri-primary">
                      {getInitials(paciente.nome)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-nutri-text">
                          {paciente.nome}
                        </p>
                        <Badge
                          tone={paciente.status === 'ativo' ? 'success' : 'neutral'}
                        >
                          {paciente.status === 'ativo' ? 'Ativo' : 'Inativo'}
                        </Badge>
                        <Badge tone="primary">
                          {LABELS_OBJETIVO[paciente.objetivo]}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-xs tabular-nums text-nutri-muted">
                        {calculateAge(paciente.data_nascimento)} anos
                        {paciente.email ? ` · ${paciente.email}` : ''}
                        {paciente.telefone ? ` · ${paciente.telefone}` : ''}
                      </p>
                      {(paciente.restricoes_alimentares.length > 0 ||
                        paciente.alergias.length > 0) && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {paciente.restricoes_alimentares
                            .slice(0, 3)
                            .map((item) => (
                              <Badge
                                key={`restricao-${item}`}
                                tone="alert"
                                className="px-2 py-0 text-[10px]"
                              >
                                {item}
                              </Badge>
                            ))}
                          {paciente.alergias.slice(0, 2).map((item) => (
                            <Badge
                              key={`alergia-${item}`}
                              tone="error"
                              className="px-2 py-0 text-[10px]"
                            >
                              Alergia: {item}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:justify-end">
                      {paciente.ultima_avaliacao ? (
                        <div className="text-left sm:text-right">
                          <p className="inline-flex items-center gap-1 text-sm font-bold tabular-nums text-nutri-primary">
                            <Target
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                              aria-hidden
                            />
                            {formatInteger(
                              paciente.ultima_avaliacao.meta_calorica_kcal,
                            )}{' '}
                            kcal
                          </p>
                          <p className="text-[11px] tabular-nums text-nutri-muted">
                            {formatNumber(paciente.ultima_avaliacao.imc)} IMC ·{' '}
                            {formatDate(paciente.ultima_avaliacao.data_avaliacao)}
                          </p>
                        </div>
                      ) : (
                        <Badge tone="alert">Sem avaliação</Badge>
                      )}

                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-nutri-muted/50 transition-transform duration-150 nutri-spring group-hover:translate-x-0.5 group-hover:text-nutri-primary"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
