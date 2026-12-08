import Link from 'next/link'
import { ArrowUpRight, ChevronRight, Target, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { LABELS_OBJETIVO } from '@/lib/nutrition/calculations'
import type { PacienteComUltimaAvaliacao } from '@/lib/pacientes/data'
import {
  calculateAge,
  formatDate,
  formatInteger,
  formatNumber,
  getInitials,
} from '@/lib/utils'

interface RecentPatientsProps {
  pacientes: PacienteComUltimaAvaliacao[]
}

/** Acesso rápido aos últimos pacientes cadastrados. */
export function RecentPatients({ pacientes }: RecentPatientsProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Atendimentos recentes</CardTitle>
          <p className="mt-1 text-sm text-nutri-muted">
            Últimos pacientes cadastrados no consultório.
          </p>
        </div>
        <Link
          href="/pacientes"
          className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-primary hover:text-nutri-primary-hover"
        >
          Ver todos
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        </Link>
      </CardHeader>

      <CardContent>
        {pacientes.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Nenhum paciente cadastrado ainda"
            description="Cadastre o primeiro paciente para acompanhar avaliações antropométricas e evolução clínica."
            action={{ href: '/pacientes/novo', label: 'Cadastrar paciente' }}
          />
        ) : (
          <ul className="space-y-1">
            {pacientes.map((paciente) => (
              <li key={paciente.id}>
                <Link
                  href={`/pacientes/${paciente.id}`}
                  className="group -mx-2.5 flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-[background-color,transform] duration-150 nutri-spring hover:bg-nutri-bg/70 active:scale-[0.995]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nutri-surface text-sm font-bold text-nutri-primary">
                    {getInitials(paciente.nome)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-nutri-text">
                        {paciente.nome}
                      </p>
                      {paciente.status === 'inativo' && (
                        <Badge tone="neutral">Inativo</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs tabular-nums text-nutri-muted">
                      {calculateAge(paciente.data_nascimento)} anos ·{' '}
                      {LABELS_OBJETIVO[paciente.objetivo]}
                    </p>
                  </div>

                  <div className="hidden shrink-0 text-right sm:block">
                    {paciente.ultima_avaliacao ? (
                      <>
                        <p className="inline-flex items-center gap-1 text-sm font-bold tabular-nums text-nutri-primary">
                          <Target className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                          {formatInteger(
                            paciente.ultima_avaliacao.meta_calorica_kcal,
                          )}{' '}
                          kcal
                        </p>
                        <p className="text-[11px] tabular-nums text-nutri-muted">
                          {formatNumber(paciente.ultima_avaliacao.imc)} IMC ·{' '}
                          {formatDate(paciente.ultima_avaliacao.data_avaliacao)}
                        </p>
                      </>
                    ) : (
                      <Badge tone="alert">Sem avaliação</Badge>
                    )}
                  </div>

                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-nutri-muted/50 transition-transform duration-150 nutri-spring group-hover:translate-x-0.5 group-hover:text-nutri-primary"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {pacientes.length > 0 && (
          <div className="mt-4 flex justify-end">
            <Link href="/pacientes/novo">
              <Button size="sm">
                <Users className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                Novo paciente
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
