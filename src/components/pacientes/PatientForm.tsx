'use client'

import { useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  ClipboardList,
  Loader2,
  Save,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { TagInput } from '@/components/ui/tag-input'
import { Textarea } from '@/components/ui/textarea'
import {
  LABELS_ATIVIDADE,
  LABELS_OBJETIVO,
} from '@/lib/nutrition/calculations'
import type { ContextoPacienteCalculo } from '@/lib/pacientes/calculo'
import {
  atualizarPacienteSchema,
  criarPacienteSchema,
} from '@/lib/pacientes/schemas'
import { todayISO } from '@/lib/utils'
import type { Paciente } from '@/types/database'
import type {
  FormulaTmb,
  NivelAtividade,
  Objetivo,
  Sexo,
  StatusPaciente,
} from '@/types/nutrition'
import {
  AssessmentFields,
  AssessmentPreview,
  criarValoresAvaliacao,
  montarPayloadAvaliacao,
  type AssessmentFormValues,
} from './AssessmentForm'

interface PatientFormProps {
  mode: 'create' | 'edit'
  paciente?: Paciente
  defaultFormula?: FormulaTmb
}

interface DadosPacienteForm {
  nome: string
  email: string
  telefone: string
  data_nascimento: string
  sexo: Sexo
  objetivo: Objetivo
  nivel_atividade: NivelAtividade
  status: StatusPaciente
  preferencias: string
  observacoes_clinicas: string
}

export function PatientForm({
  mode,
  paciente,
  defaultFormula = 'mifflin_st_jeor',
}: PatientFormProps) {
  const router = useRouter()

  const [dados, setDados] = useState<DadosPacienteForm>({
    nome: paciente?.nome ?? '',
    email: paciente?.email ?? '',
    telefone: paciente?.telefone ?? '',
    data_nascimento: paciente?.data_nascimento ?? '',
    sexo: paciente?.sexo ?? 'feminino',
    objetivo: paciente?.objetivo ?? 'reeducacao_alimentar',
    nivel_atividade: paciente?.nivel_atividade ?? 'moderado',
    status: paciente?.status ?? 'ativo',
    preferencias: paciente?.preferencias ?? '',
    observacoes_clinicas: paciente?.observacoes_clinicas ?? '',
  })

  const [restricoes, setRestricoes] = useState<string[]>(
    paciente?.restricoes_alimentares ?? [],
  )
  const [alergias, setAlergias] = useState<string[]>(paciente?.alergias ?? [])

  const [incluirAvaliacao, setIncluirAvaliacao] = useState(mode === 'create')
  const [avaliacao, setAvaliacao] = useState<AssessmentFormValues>(() =>
    criarValoresAvaliacao(defaultFormula, todayISO()),
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const contextoAvaliacao: ContextoPacienteCalculo = useMemo(
    () => ({
      data_nascimento: dados.data_nascimento,
      sexo: dados.sexo,
      objetivo: dados.objetivo,
      nivel_atividade: dados.nivel_atividade,
    }),
    [dados.data_nascimento, dados.sexo, dados.objetivo, dados.nivel_atividade],
  )

  function atualizarDados(patch: Partial<DadosPacienteForm>) {
    setDados((atual) => ({ ...atual, ...patch }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const base = {
      nome: dados.nome,
      email: dados.email,
      telefone: dados.telefone,
      data_nascimento: dados.data_nascimento,
      sexo: dados.sexo,
      objetivo: dados.objetivo,
      nivel_atividade: dados.nivel_atividade,
      restricoes_alimentares: restricoes,
      alergias,
      preferencias: dados.preferencias,
      observacoes_clinicas: dados.observacoes_clinicas,
      status: dados.status,
    }

    const payload =
      mode === 'create' && incluirAvaliacao
        ? { ...base, avaliacao_inicial: montarPayloadAvaliacao(avaliacao) }
        : base

    const schema = mode === 'create' ? criarPacienteSchema : atualizarPacienteSchema
    const parsed = schema.safeParse(payload)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Confira os dados informados.')
      return
    }

    setLoading(true)

    try {
      const url =
        mode === 'create' ? '/api/pacientes' : `/api/pacientes/${paciente?.id}`
      const resposta = await fetch(url, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })

      const json = (await resposta.json().catch(() => null)) as
        | { error?: string; paciente?: { id?: string } }
        | null

      if (!resposta.ok) {
        setError(json?.error ?? 'Não foi possível salvar o paciente.')
        return
      }

      const destinoId =
        mode === 'create' ? json?.paciente?.id : paciente?.id

      router.push(destinoId ? `/pacientes/${destinoId}` : '/pacientes')
      router.refresh()
    } catch {
      setError('Falha de conexão ao salvar o paciente. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-control border border-nutri-error/25 bg-nutri-error/8 px-3.5 py-3 text-sm text-nutri-error"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden
          />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <CardContent className="space-y-8">
          <section className="space-y-4">
            <div>
              <h3 className="text-sm font-bold tracking-[-0.01em] text-nutri-text">
                Dados pessoais
              </h3>
              <p className="mt-0.5 text-xs text-nutri-muted">
                Identificação e contato do paciente.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="nome">Nome completo *</Label>
                <Input
                  id="nome"
                  value={dados.nome}
                  onChange={(event) => atualizarDados({ nome: event.target.value })}
                  placeholder="Ex.: Maria Oliveira"
                  disabled={loading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="data_nascimento">Data de nascimento *</Label>
                <Input
                  id="data_nascimento"
                  type="date"
                  value={dados.data_nascimento}
                  onChange={(event) =>
                    atualizarDados({ data_nascimento: event.target.value })
                  }
                  disabled={loading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sexo">Sexo biológico *</Label>
                <Select
                  id="sexo"
                  value={dados.sexo}
                  onChange={(event) =>
                    atualizarDados({ sexo: event.target.value as Sexo })
                  }
                  disabled={loading}
                >
                  <option value="feminino">Feminino</option>
                  <option value="masculino">Masculino</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={dados.email}
                  onChange={(event) => atualizarDados({ email: event.target.value })}
                  placeholder="paciente@email.com"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefone">Telefone / WhatsApp</Label>
                <Input
                  id="telefone"
                  value={dados.telefone}
                  onChange={(event) =>
                    atualizarDados({ telefone: event.target.value })
                  }
                  placeholder="+55 (11) 99999-9999"
                  disabled={loading}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="text-sm font-bold tracking-[-0.01em] text-nutri-text">
                Objetivo clínico
              </h3>
              <p className="mt-0.5 text-xs text-nutri-muted">
                Define o ajuste calórico e a distribuição de macronutrientes.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="objetivo">Objetivo</Label>
                <Select
                  id="objetivo"
                  value={dados.objetivo}
                  onChange={(event) =>
                    atualizarDados({ objetivo: event.target.value as Objetivo })
                  }
                  disabled={loading}
                >
                  {Object.entries(LABELS_OBJETIVO).map(([valor, label]) => (
                    <option key={valor} value={valor}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="nivel_atividade">Nível de atividade</Label>
                <Select
                  id="nivel_atividade"
                  value={dados.nivel_atividade}
                  onChange={(event) =>
                    atualizarDados({
                      nivel_atividade: event.target.value as NivelAtividade,
                    })
                  }
                  disabled={loading}
                >
                  {Object.entries(LABELS_ATIVIDADE).map(([valor, label]) => (
                    <option key={valor} value={valor}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  id="status"
                  value={dados.status}
                  onChange={(event) =>
                    atualizarDados({
                      status: event.target.value as StatusPaciente,
                    })
                  }
                  disabled={loading}
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Inativo</option>
                </Select>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="text-sm font-bold tracking-[-0.01em] text-nutri-text">
                Restrições e alergias
              </h3>
              <p className="mt-0.5 text-xs text-nutri-muted">
                Usadas para filtrar alimentos e validar planos e sugestões de IA.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="restricoes">Restrições alimentares</Label>
                <TagInput
                  id="restricoes"
                  value={restricoes}
                  onChange={setRestricoes}
                  placeholder="Ex.: lactose, glúten"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="alergias">Alergias</Label>
                <TagInput
                  id="alergias"
                  value={alergias}
                  onChange={setAlergias}
                  placeholder="Ex.: camarão, castanhas"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferencias">Preferências alimentares</Label>
              <Textarea
                id="preferencias"
                value={dados.preferencias}
                onChange={(event) =>
                  atualizarDados({ preferencias: event.target.value })
                }
                placeholder="Alimentos e preparações que o paciente gosta ou evita..."
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="observacoes_clinicas">Observações clínicas</Label>
              <Textarea
                id="observacoes_clinicas"
                value={dados.observacoes_clinicas}
                onChange={(event) =>
                  atualizarDados({ observacoes_clinicas: event.target.value })
                }
                placeholder="Condições de saúde, medicações, histórico familiar..."
                disabled={loading}
                rows={4}
              />
            </div>
          </section>
        </CardContent>
      </Card>

      {mode === 'create' && (
        <Card>
          <CardContent className="space-y-4">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-nutri-border bg-nutri-bg px-4 py-3 transition-[transform,border-color,background-color] duration-150 nutri-spring hover:border-nutri-secondary/60 active:scale-[0.995]">
              <input
                type="checkbox"
                checked={incluirAvaliacao}
                onChange={(event) => setIncluirAvaliacao(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--color-nutri-primary)]"
                disabled={loading}
              />
              <span>
                <span className="flex items-center gap-2 text-sm font-semibold text-nutri-text">
                  <ClipboardList
                    className="h-4 w-4 text-nutri-primary"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  Registrar avaliação inicial
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-nutri-muted">
                  Recomendado: já calcula IMC, TMB, GET e metas calóricas do
                  primeiro atendimento.
                </span>
              </span>
            </label>

            {incluirAvaliacao && (
              <div className="space-y-4">
                <AssessmentFields
                  values={avaliacao}
                  onChange={(patch) =>
                    setAvaliacao((atual) => ({ ...atual, ...patch }))
                  }
                  disabled={loading}
                  idPrefix="paciente-novo-avaliacao"
                />

                <AssessmentPreview
                  contexto={contextoAvaliacao}
                  values={avaliacao}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={
            mode === 'edit' && paciente ? `/pacientes/${paciente.id}` : '/pacientes'
          }
        >
          <Button type="button" variant="ghost" disabled={loading}>
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Cancelar
          </Button>
        </Link>

        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden />
              Salvando...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              {mode === 'create' ? 'Cadastrar paciente' : 'Salvar alterações'}
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
