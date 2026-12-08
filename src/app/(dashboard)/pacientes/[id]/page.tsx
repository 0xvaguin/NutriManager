import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Flame,
  Mail,
  Pencil,
  Phone,
  Plus,
  Scale,
  Target,
  User,
  UtensilsCrossed,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { EnvNotice } from '@/components/layout/EnvNotice'
import { AssessmentForm } from '@/components/pacientes/AssessmentForm'
import { AssessmentHistory } from '@/components/pacientes/AssessmentHistory'
import { DeletePatientButton } from '@/components/pacientes/DeletePatientButton'
import {
  LABELS_ATIVIDADE,
  LABELS_FORMULA,
  LABELS_OBJETIVO,
} from '@/lib/nutrition/calculations'
import {
  listarAvaliacoes,
  listarPlanosPaciente,
  obterPaciente,
} from '@/lib/pacientes/data'
import { createClient } from '@/lib/supabase/server'
import {
  calculateAge,
  formatDate,
  formatInteger,
  formatNumber,
  getInitials,
} from '@/lib/utils'
import type { StatusPlano } from '@/types/nutrition'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Prontuário do paciente',
}

interface PacientePageProps {
  params: Promise<{ id: string }>
}

const LABELS_STATUS_PLANO: Record<StatusPlano, string> = {
  rascunho: 'Rascunho',
  ativo: 'Ativo',
  arquivado: 'Arquivado',
}

const TONE_STATUS_PLANO: Record<StatusPlano, 'neutral' | 'success' | 'alert'> = {
  rascunho: 'neutral',
  ativo: 'success',
  arquivado: 'alert',
}

export default async function PacientePage({ params }: PacientePageProps) {
  const { id } = await params
  const supabase = await createClient()

  if (!supabase) {
    return (
      <div className="space-y-5">
        <Link
          href="/pacientes"
          className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-muted transition-[transform,color] duration-150 nutri-spring hover:text-nutri-primary active:scale-[0.98]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          Voltar para pacientes
        </Link>
        <EnvNotice />
      </div>
    )
  }

  const paciente = await obterPaciente(supabase, id)
  if (!paciente) notFound()

  const [avaliacoes, planos] = await Promise.all([
    listarAvaliacoes(supabase, paciente.id),
    listarPlanosPaciente(supabase, paciente.id),
  ])

  const ultima = avaliacoes[0]

  return (
    <div className="space-y-5">
      <Link
        href="/pacientes"
        className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-muted transition-[transform,color] duration-150 nutri-spring hover:text-nutri-primary active:scale-[0.98]"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        Voltar para pacientes
      </Link>

      {/* Cabeçalho do prontuário */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-nutri-surface text-lg font-bold text-nutri-primary">
                {getInitials(paciente.nome)}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-nutri-text sm:text-2xl">
                    {paciente.nome}
                  </h2>
                  <Badge
                    tone={paciente.status === 'ativo' ? 'success' : 'neutral'}
                  >
                    {paciente.status === 'ativo' ? 'Ativo' : 'Inativo'}
                  </Badge>
                  <Badge tone="primary">
                    {LABELS_OBJETIVO[paciente.objetivo]}
                  </Badge>
                </div>
                <p className="mt-1 text-sm tabular-nums text-nutri-muted">
                  {calculateAge(paciente.data_nascimento)} anos ·{' '}
                  {LABELS_ATIVIDADE[paciente.nivel_atividade]} · Nascimento em{' '}
                  {formatDate(paciente.data_nascimento)}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-nutri-muted">
                  {paciente.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                      {paciente.email}
                    </span>
                  )}
                  {paciente.telefone && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Phone className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                      {paciente.telefone}
                    </span>
                  )}
                </div>

                {(paciente.alergias.length > 0 ||
                  paciente.restricoes_alimentares.length > 0) && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {paciente.alergias.map((item) => (
                      <Badge key={`header-alergia-${item}`} tone="error">
                        Alergia: {item}
                      </Badge>
                    ))}
                    {paciente.restricoes_alimentares.map((item) => (
                      <Badge key={`header-restricao-${item}`} tone="alert">
                        Restrição: {item}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-start gap-2">
              <Link href={`/pacientes/${paciente.id}/editar`}>
                <Button variant="outline" size="sm">
                  <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                  Editar
                </Button>
              </Link>
              <DeletePatientButton
                pacienteId={paciente.id}
                pacienteNome={paciente.nome}
              />
            </div>
          </div>

          {ultima && (
            <div className="grid gap-3 border-t border-nutri-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <ResumoMetrica
                icon={Scale}
                label="Peso atual"
                value={`${formatNumber(Number(ultima.peso_kg))} kg`}
                hint={formatDate(ultima.data_avaliacao)}
              />
              <ResumoMetrica
                icon={ClipboardList}
                label="IMC"
                value={formatNumber(Number(ultima.imc))}
                hint={ultima.classificacao_imc}
              />
              <ResumoMetrica
                icon={Target}
                label="Meta calórica"
                value={`${formatInteger(Number(ultima.meta_calorica_kcal))} kcal`}
                hint={`TMB ${formatInteger(Number(ultima.tmb_kcal))} kcal`}
              />
              <ResumoMetrica
                icon={Flame}
                label="GET"
                value={`${formatInteger(Number(ultima.get_kcal))} kcal`}
                hint={LABELS_FORMULA[ultima.formula_tmb]}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        {/* Coluna principal */}
        <div className="space-y-4">
          <AssessmentForm
            paciente={{
              id: paciente.id,
              nome: paciente.nome,
              data_nascimento: paciente.data_nascimento,
              sexo: paciente.sexo,
              objetivo: paciente.objetivo,
              nivel_atividade: paciente.nivel_atividade,
            }}
            defaultOpen={avaliacoes.length === 0}
          />

          <AssessmentHistory avaliacoes={avaliacoes} />
        </div>

        {/* Coluna lateral */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User
                  className="h-4 w-4 text-nutri-primary"
                  strokeWidth={1.75}
                  aria-hidden
                />
                Dados clínicos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Sexo" value={paciente.sexo === 'masculino' ? 'Masculino' : 'Feminino'} />
                <Info
                  label="Atividade"
                  value={LABELS_ATIVIDADE[paciente.nivel_atividade]}
                />
                <Info
                  label="Objetivo"
                  value={LABELS_OBJETIVO[paciente.objetivo]}
                />
                <Info
                  label="Status"
                  value={paciente.status === 'ativo' ? 'Ativo' : 'Inativo'}
                />
              </div>

              <div>
                <p className="nutri-label">Restrições alimentares</p>
                {paciente.restricoes_alimentares.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {paciente.restricoes_alimentares.map((item) => (
                      <Badge key={item} tone="alert">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-nutri-muted">Nenhuma registrada.</p>
                )}
              </div>

              <div>
                <p className="nutri-label">Alergias</p>
                {paciente.alergias.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {paciente.alergias.map((item) => (
                      <Badge key={item} tone="error">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-nutri-muted">Nenhuma registrada.</p>
                )}
              </div>

              {paciente.preferencias && (
                <div>
                  <p className="nutri-label">Preferências</p>
                  <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-nutri-muted">
                    {paciente.preferencias}
                  </p>
                </div>
              )}

              {paciente.observacoes_clinicas && (
                <div>
                  <p className="nutri-label">Observações clínicas</p>
                  <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-nutri-muted">
                    {paciente.observacoes_clinicas}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <UtensilsCrossed
                  className="h-4 w-4 text-nutri-primary"
                  strokeWidth={1.75}
                  aria-hidden
                />
                Planos alimentares
              </CardTitle>
              <Link href={`/planos/novo?paciente=${paciente.id}`}>
                <Button size="sm" variant="secondary">
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                  Novo
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {planos.length === 0 ? (
                <p className="rounded-xl border border-dashed border-nutri-border bg-nutri-bg px-3 py-6 text-center text-xs leading-relaxed text-nutri-muted">
                  Nenhum plano alimentar criado para este paciente.
                </p>
              ) : (
                <ul className="space-y-2">
                  {planos.map((plano) => (
                    <li key={plano.id}>
                      <Link
                        href={`/planos/${plano.id}`}
                        className="flex items-start justify-between gap-2 rounded-xl border border-nutri-border bg-nutri-card px-3 py-2.5 transition-[transform,border-color,background-color] duration-150 nutri-spring hover:border-nutri-secondary hover:bg-nutri-bg active:scale-[0.995]"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-nutri-text">
                            {plano.titulo}
                          </span>
                          <span className="mt-0.5 block text-[11px] tabular-nums text-nutri-muted">
                            Meta {formatInteger(Number(plano.meta_calorica_kcal))} kcal
                            · Total{' '}
                            {formatInteger(Number(plano.total_calorias_kcal))} kcal
                          </span>
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] tabular-nums text-nutri-muted">
                            <CalendarDays className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                            {formatDate(plano.data_inicio ?? plano.created_at)}
                          </span>
                        </span>
                        <Badge tone={TONE_STATUS_PLANO[plano.status]}>
                          {LABELS_STATUS_PLANO[plano.status]}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function ResumoMetrica({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Scale
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-xl border border-nutri-border bg-nutri-bg px-3 py-2.5">
      <p className="flex items-center gap-1 text-[10px] font-bold tracking-wide text-nutri-muted uppercase">
        <Icon className="h-3 w-3" strokeWidth={1.75} aria-hidden />
        {label}
      </p>
      <p className="mt-0.5 text-base font-bold tabular-nums text-nutri-text">
        {value}
      </p>
      <p className="truncate text-[11px] tabular-nums text-nutri-muted">{hint}</p>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold tracking-wide text-nutri-muted uppercase">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-medium text-nutri-text">{value}</p>
    </div>
  )
}
