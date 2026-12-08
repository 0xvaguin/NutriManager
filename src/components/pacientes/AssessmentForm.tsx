'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Droplets,
  Flame,
  Loader2,
  Save,
  Scale,
  Target,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { LABELS_FORMULA } from '@/lib/nutrition/calculations'
import {
  calcularAvaliacaoPaciente,
  type ContextoPacienteCalculo,
  type ResultadoCalculoAvaliacao,
} from '@/lib/pacientes/calculo'
import { avaliacaoInputSchema } from '@/lib/pacientes/schemas'
import {
  formatInteger,
  formatKcal,
  formatNumber,
  todayISO,
} from '@/lib/utils'
import type { FormulaTmb } from '@/types/nutrition'

/* =========================================================
   ESTADO DO FORMULÁRIO
   ========================================================= */

export interface AssessmentFormValues {
  data_avaliacao: string
  peso_kg: string
  altura_cm: string
  circunferencia_cintura_cm: string
  circunferencia_quadril_cm: string
  percentual_gordura: string
  formula_tmb: FormulaTmb
  ajuste_calorico_kcal: string
  observacoes: string
}

export function criarValoresAvaliacao(
  formula: FormulaTmb = 'mifflin_st_jeor',
  data = todayISO(),
): AssessmentFormValues {
  return {
    data_avaliacao: data,
    peso_kg: '',
    altura_cm: '',
    circunferencia_cintura_cm: '',
    circunferencia_quadril_cm: '',
    percentual_gordura: '',
    formula_tmb: formula,
    ajuste_calorico_kcal: '',
    observacoes: '',
  }
}

function parseNumero(valor: string): number | undefined {
  const limpo = valor.trim().replace(',', '.')
  if (!limpo) return undefined
  const numero = Number(limpo)
  return Number.isFinite(numero) ? numero : undefined
}

/** Payload cru (strings) aceito pelos schemas Zod com `coerce`. */
export function montarPayloadAvaliacao(values: AssessmentFormValues) {
  return {
    data_avaliacao: values.data_avaliacao || undefined,
    peso_kg: values.peso_kg,
    altura_cm: values.altura_cm,
    circunferencia_cintura_cm: values.circunferencia_cintura_cm || undefined,
    circunferencia_quadril_cm: values.circunferencia_quadril_cm || undefined,
    percentual_gordura: values.percentual_gordura || undefined,
    formula_tmb: values.formula_tmb,
    ajuste_calorico_kcal: values.ajuste_calorico_kcal.trim() || undefined,
    observacoes: values.observacoes.trim() || undefined,
  }
}

/** Prévia determinística usada no cliente (mesma função do servidor). */
export function calcularPreviaAvaliacao(
  contexto: ContextoPacienteCalculo,
  values: AssessmentFormValues,
): ResultadoCalculoAvaliacao | null {
  const peso = parseNumero(values.peso_kg)
  const altura = parseNumero(values.altura_cm)
  if (!peso || !altura) return null

  return calcularAvaliacaoPaciente(contexto, {
    peso_kg: peso,
    altura_cm: altura,
    data_avaliacao: values.data_avaliacao || undefined,
    circunferencia_cintura_cm: parseNumero(values.circunferencia_cintura_cm),
    circunferencia_quadril_cm: parseNumero(values.circunferencia_quadril_cm),
    percentual_gordura: parseNumero(values.percentual_gordura),
    formula_tmb: values.formula_tmb,
    ajuste_calorico_kcal: parseNumero(values.ajuste_calorico_kcal),
    observacoes: values.observacoes.trim() || undefined,
  })
}

/* =========================================================
   CAMPOS REUTILIZÁVEIS
   ========================================================= */

interface AssessmentFieldsProps {
  values: AssessmentFormValues
  onChange: (patch: Partial<AssessmentFormValues>) => void
  disabled?: boolean
  idPrefix?: string
}

export function AssessmentFields({
  values,
  onChange,
  disabled,
  idPrefix = 'avaliacao',
}: AssessmentFieldsProps) {
  const id = (campo: string) => `${idPrefix}-${campo}`

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor={id('data')}>Data da avaliação</Label>
        <Input
          id={id('data')}
          type="date"
          value={values.data_avaliacao}
          onChange={(event) => onChange({ data_avaliacao: event.target.value })}
          disabled={disabled}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={id('peso')}>Peso (kg) *</Label>
        <Input
          id={id('peso')}
          inputMode="decimal"
          placeholder="Ex.: 72,4"
          value={values.peso_kg}
          onChange={(event) => onChange({ peso_kg: event.target.value })}
          disabled={disabled}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={id('altura')}>Altura (cm) *</Label>
        <Input
          id={id('altura')}
          inputMode="decimal"
          placeholder="Ex.: 168"
          value={values.altura_cm}
          onChange={(event) => onChange({ altura_cm: event.target.value })}
          disabled={disabled}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={id('percentual')}>% de gordura corporal</Label>
        <Input
          id={id('percentual')}
          inputMode="decimal"
          placeholder="Opcional"
          value={values.percentual_gordura}
          onChange={(event) =>
            onChange({ percentual_gordura: event.target.value })
          }
          disabled={disabled}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={id('cintura')}>Circunferência da cintura (cm)</Label>
        <Input
          id={id('cintura')}
          inputMode="decimal"
          placeholder="Opcional"
          value={values.circunferencia_cintura_cm}
          onChange={(event) =>
            onChange({ circunferencia_cintura_cm: event.target.value })
          }
          disabled={disabled}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={id('quadril')}>Circunferência do quadril (cm)</Label>
        <Input
          id={id('quadril')}
          inputMode="decimal"
          placeholder="Opcional"
          value={values.circunferencia_quadril_cm}
          onChange={(event) =>
            onChange({ circunferencia_quadril_cm: event.target.value })
          }
          disabled={disabled}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={id('formula')}>Fórmula de TMB</Label>
        <Select
          id={id('formula')}
          value={values.formula_tmb}
          onChange={(event) =>
            onChange({ formula_tmb: event.target.value as FormulaTmb })
          }
          disabled={disabled}
        >
          <option value="mifflin_st_jeor">
            {LABELS_FORMULA.mifflin_st_jeor}
          </option>
          <option value="harris_benedict">
            {LABELS_FORMULA.harris_benedict}
          </option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor={id('ajuste')}>Ajuste calórico (kcal)</Label>
        <Input
          id={id('ajuste')}
          inputMode="numeric"
          placeholder="Automático pelo objetivo"
          value={values.ajuste_calorico_kcal}
          onChange={(event) =>
            onChange({ ajuste_calorico_kcal: event.target.value })
          }
          disabled={disabled}
        />
        <p className="text-[11px] leading-relaxed text-nutri-muted">
          Deixe vazio para aplicar o ajuste padrão do objetivo clínico.
        </p>
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={id('observacoes')}>Observações da consulta</Label>
        <Textarea
          id={id('observacoes')}
          placeholder="Adesão, queixas, evolução, conduta..."
          value={values.observacoes}
          onChange={(event) => onChange({ observacoes: event.target.value })}
          disabled={disabled}
        />
      </div>
    </div>
  )
}

/* =========================================================
   PRÉVIA EM TEMPO REAL
   ========================================================= */

interface AssessmentPreviewProps {
  contexto: ContextoPacienteCalculo
  values: AssessmentFormValues
  className?: string
}

export function AssessmentPreview({
  contexto,
  values,
  className,
}: AssessmentPreviewProps) {
  const previa = useMemo(
    () => calcularPreviaAvaliacao(contexto, values),
    [contexto, values],
  )

  if (!previa) {
    return (
      <div
        className={`rounded-xl border border-dashed border-nutri-border bg-nutri-bg px-4 py-6 text-center text-xs leading-relaxed text-nutri-muted ${className ?? ''}`}
      >
        Informe peso e altura para visualizar IMC, TMB, GET e metas calóricas
        em tempo real.
      </div>
    )
  }

  const { resultado, idade } = previa

  return (
    <div
      className={`rounded-xl border border-nutri-border bg-nutri-surface p-4 ${className ?? ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-nutri-primary uppercase">
          Prévia em tempo real
        </p>
        <span className="text-[11px] tabular-nums text-nutri-muted">
          {idade} anos
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <PreviewMetric
          icon={Scale}
          label="IMC"
          value={formatNumber(resultado.imc)}
          hint={resultado.classificacao_imc}
        />
        <PreviewMetric
          icon={Flame}
          label="TMB"
          value={formatInteger(resultado.tmb)}
          hint="kcal/dia"
        />
        <PreviewMetric
          icon={Target}
          label="GET"
          value={formatInteger(resultado.get_kcal)}
          hint="kcal/dia"
        />
        <PreviewMetric
          icon={ClipboardList}
          label="Meta"
          value={formatInteger(resultado.meta_calorica_kcal)}
          hint="kcal/dia"
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <Macro label="Proteína" value={`${formatNumber(resultado.meta_proteina_g)} g`} />
        <Macro label="Carboidrato" value={`${formatNumber(resultado.meta_carboidrato_g)} g`} />
        <Macro label="Gordura" value={`${formatNumber(resultado.meta_gordura_g)} g`} />
        <Macro label="Fibras" value={`${formatNumber(resultado.meta_fibra_g)} g`} />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-nutri-muted">
        <Badge tone="primary">
          <Droplets className="h-3 w-3" strokeWidth={1.75} aria-hidden />
          {formatInteger(resultado.meta_agua_ml)} ml de água
        </Badge>
        {resultado.piso_calorico_aplicado && (
          <Badge tone="alert">Piso calórico clínico aplicado</Badge>
        )}
        {resultado.fallback_percentual_aplicado && (
          <Badge tone="alert">Macros por fallback percentual</Badge>
        )}
      </div>
    </div>
  )
}

function PreviewMetric({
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
    <div className="rounded-lg border border-nutri-border/70 bg-nutri-card px-2.5 py-2 shadow-xs">
      <span className="flex items-center gap-1 text-[10px] font-semibold tracking-wide text-nutri-muted uppercase">
        <Icon className="h-3 w-3" strokeWidth={1.75} aria-hidden />
        {label}
      </span>
      <p className="mt-0.5 text-base font-bold tabular-nums text-nutri-text">
        {value}
      </p>
      <p className="truncate text-[10px] text-nutri-muted">{hint}</p>
    </div>
  )
}

function Macro({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-nutri-border/60 bg-nutri-card px-2.5 py-1.5">
      <p className="text-[10px] font-semibold tracking-wide text-nutri-muted uppercase">
        {label}
      </p>
      <p className="font-bold tabular-nums text-nutri-text">{value}</p>
    </div>
  )
}

/* =========================================================
   FORMULÁRIO DE NOVA AVALIAÇÃO
   ========================================================= */

interface AssessmentFormProps {
  paciente: ContextoPacienteCalculo & { id: string; nome: string }
  defaultFormula?: FormulaTmb
  defaultOpen?: boolean
}

export function AssessmentForm({
  paciente,
  defaultFormula = 'mifflin_st_jeor',
  defaultOpen = true,
}: AssessmentFormProps) {
  const router = useRouter()
  const [aberta, setAberta] = useState(defaultOpen)
  const [values, setValues] = useState(() =>
    criarValoresAvaliacao(defaultFormula),
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  const formContentId = `nova-avaliacao-conteudo-${paciente.id}`

  const contexto: ContextoPacienteCalculo = useMemo(
    () => ({
      data_nascimento: paciente.data_nascimento,
      sexo: paciente.sexo,
      objetivo: paciente.objetivo,
      nivel_atividade: paciente.nivel_atividade,
    }),
    [paciente],
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSucesso(null)

    const parsed = avaliacaoInputSchema.safeParse(montarPayloadAvaliacao(values))
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados da avaliação inválidos.')
      return
    }

    setLoading(true)
    try {
      const resposta = await fetch(`/api/pacientes/${paciente.id}/avaliacoes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })

      const json = (await resposta.json().catch(() => null)) as
        | { error?: string }
        | null

      if (!resposta.ok) {
        setError(json?.error ?? 'Não foi possível registrar a avaliação.')
        return
      }

      setValues(criarValoresAvaliacao(values.formula_tmb))
      setSucesso('Avaliação registrada com metas recalculadas.')
      router.refresh()
    } catch {
      setError('Falha de conexão ao registrar a avaliação. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader className={aberta ? 'pb-0' : 'pb-5 sm:pb-6'}>
        <button
          type="button"
          aria-expanded={aberta}
          aria-controls={formContentId}
          onClick={() => setAberta((atual) => !atual)}
          className="group -mx-2 -my-1 flex w-[calc(100%+1rem)] items-start justify-between gap-3 rounded-xl px-2 py-1 text-left transition-[transform,background-color] duration-150 nutri-spring hover:bg-nutri-bg active:scale-[0.995]"
        >
          <div className="min-w-0">
            <CardTitle>Nova avaliação antropométrica</CardTitle>
            <p className="mt-1 text-sm text-nutri-muted">
              Os valores de IMC, TMB, GET e macros são recalculados automaticamente.
            </p>
          </div>

          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-control border border-nutri-border bg-nutri-bg px-2.5 py-1 text-xs font-semibold text-nutri-text transition-colors group-hover:border-nutri-secondary/60 group-hover:text-nutri-primary">
            <span>{aberta ? 'Recolher' : 'Nova avaliação'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-nutri-muted transition-transform duration-150 nutri-spring ${
                aberta ? 'rotate-180' : ''
              }`}
              strokeWidth={1.75}
              aria-hidden
            />
          </span>
        </button>
      </CardHeader>
      <CardContent id={formContentId} className={aberta ? '' : 'hidden'}>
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

          {sucesso && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-control border border-nutri-success/25 bg-nutri-success/8 px-3.5 py-3 text-sm text-nutri-success"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden
              />
              <span>{sucesso}</span>
            </div>
          )}

          <AssessmentFields
            values={values}
            onChange={(patch) => setValues((atual) => ({ ...atual, ...patch }))}
            disabled={loading}
            idPrefix={`nova-avaliacao-${paciente.id}`}
          />

          <AssessmentPreview contexto={contexto} values={values} />

          <div className="flex items-center justify-end gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  Registrando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                  Registrar avaliação
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
