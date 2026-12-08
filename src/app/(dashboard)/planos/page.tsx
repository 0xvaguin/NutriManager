import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Calendar,
  FileText,
  Filter,
  Plus,
  Printer,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { EnvNotice } from '@/components/layout/EnvNotice'
import { DuplicatePlanButton } from '@/components/planos/DuplicatePlanButton'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { LABELS_OBJETIVO } from '@/lib/nutrition/calculations'
import { listarPlanos, type PlanoComPaciente } from '@/lib/planos/data'
import { createClient } from '@/lib/supabase/server'
import { formatDate, formatInteger, formatNumber } from '@/lib/utils'
import type { StatusPlano } from '@/types/nutrition'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Planos alimentares',
}

interface PlanosPageProps {
  searchParams: Promise<{ q?: string; status?: string; paciente?: string }>
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const STATUS_VALIDOS: readonly StatusPlano[] = ['rascunho', 'ativo', 'arquivado']

const STATUS_BADGE: Record<StatusPlano, { label: string; tone: BadgeTone }> = {
  rascunho: { label: 'Rascunho', tone: 'neutral' },
  ativo: { label: 'Ativo', tone: 'success' },
  arquivado: { label: 'Arquivado', tone: 'alert' },
}

function parseStatus(valor?: string): StatusPlano | undefined {
  if (!valor) return undefined
  return STATUS_VALIDOS.includes(valor as StatusPlano)
    ? (valor as StatusPlano)
    : undefined
}

export default async function PlanosPage({ searchParams }: PlanosPageProps) {
  const supabase = await createClient()
  if (!supabase) {
    return (
      <div className="space-y-5">
        <EnvNotice />
      </div>
    )
  }

  const params = await searchParams
  const q = params.q?.trim() ?? ''
  const status = parseStatus(params.status)
  const pacienteBruto = params.paciente?.trim() ?? ''
  const pacienteId = UUID_REGEX.test(pacienteBruto) ? pacienteBruto : undefined

  let planos: PlanoComPaciente[] = []
  let erro: string | null = null

  try {
    planos = await listarPlanos(supabase, {
      q: q || undefined,
      status,
      pacienteId,
    })
  } catch (error) {
    console.error('[planos]', error)
    erro = 'Não foi possível carregar os planos alimentares.'
  }

  const temFiltro = Boolean(q || status || pacienteId)
  const novoHref = pacienteId ? `/planos/novo?paciente=${pacienteId}` : '/planos/novo'

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-nutri-text">
            Planos alimentares
          </h2>
          <p className="mt-1 text-sm tabular-nums text-nutri-muted">
            {planos.length}{' '}
            {planos.length === 1 ? 'plano encontrado' : 'planos encontrados'}
            {temFiltro ? ' com os filtros atuais' : ''}.
          </p>
        </div>

        <Link href={novoHref}>
          <Button>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Novo plano alimentar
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

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form
            action="/planos"
            method="get"
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            {pacienteId && (
              <input type="hidden" name="paciente" value={pacienteId} />
            )}

            <div className="flex-1 space-y-2">
              <label
                htmlFor="q"
                className="block text-xs font-semibold tracking-wide text-nutri-muted uppercase"
              >
                Buscar por título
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
                  defaultValue={q}
                  placeholder="Ex.: Plano alimentar de Maria"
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
                <option value="rascunho">Rascunho</option>
                <option value="ativo">Ativo</option>
                <option value="arquivado">Arquivado</option>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit">
                <Filter className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                Filtrar
              </Button>
              {temFiltro && (
                <Link href="/planos">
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

      {planos.length === 0 ? (
        <Card>
          <CardContent className="p-5 sm:p-6">
            <EmptyState
              icon={UtensilsCrossed}
              title={
                temFiltro
                  ? 'Nenhum plano encontrado'
                  : 'Nenhum plano alimentar cadastrado'
              }
              description={
                temFiltro
                  ? 'Ajuste a busca ou o filtro de status para encontrar o plano desejado.'
                  : 'Crie o primeiro plano alimentar para montar refeições com a Tabela TACO e gerar o PDF do paciente.'
              }
              action={
                temFiltro
                  ? { href: '/planos', label: 'Limpar filtros' }
                  : { href: novoHref, label: 'Novo plano alimentar' }
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {planos.map((plano) => {
            const statusInfo = STATUS_BADGE[plano.status]
            return (
              <Card key={plano.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                    {plano.gerado_por_ia && (
                      <Badge tone="ai">
                        <Sparkles className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                        Sugestão automática
                      </Badge>
                    )}
                  </div>
                  <div>
                    <CardTitle className="line-clamp-2">{plano.titulo}</CardTitle>
                    <p className="mt-1 text-xs text-nutri-muted">
                      {plano.paciente_nome} ·{' '}
                      {LABELS_OBJETIVO[plano.paciente_objetivo]}
                    </p>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-4">
                  <div className="rounded-xl bg-nutri-bg px-3.5 py-2.5">
                    <p className="text-sm font-bold tabular-nums text-nutri-primary">
                      {formatInteger(plano.total_calorias_kcal)} /{' '}
                      {formatInteger(plano.meta_calorica_kcal)} kcal
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-nutri-muted">
                      P {formatNumber(plano.total_proteina_g, 0)}g · C{' '}
                      {formatNumber(plano.total_carboidrato_g, 0)}g · G{' '}
                      {formatNumber(plano.total_gordura_g, 0)}g
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-nutri-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                      Início: {formatDate(plano.data_inicio)}
                    </span>
                    <span>Atualizado: {formatDate(plano.updated_at)}</span>
                  </div>
                </CardContent>

                <CardFooter className="justify-between gap-2 pt-4">
                  <Link href={`/planos/${plano.id}`} className="flex-1">
                    <Button size="sm" className="w-full">
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                      Abrir montador
                    </Button>
                  </Link>
                  <DuplicatePlanButton
                    planoId={plano.id}
                    planoTitulo={plano.titulo}
                    pacienteId={plano.paciente_id}
                    pacienteNome={plano.paciente_nome}
                    label=""
                    size="icon"
                    className="h-9 w-9"
                  />
                  <Link href={`/planos/${plano.id}/imprimir`} title="Imprimir A4">
                    <Button size="icon" variant="outline" className="h-9 w-9" aria-label={`Imprimir ${plano.titulo}`}>
                      <Printer className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
