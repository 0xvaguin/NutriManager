'use client'

import { useMemo, useState } from 'react'
import {
  Activity,
  Calculator,
  Flame,
  Info,
  RotateCcw,
  Scale,
  Sparkles,
  Target,
  Wheat,
  Droplets,
} from 'lucide-react'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  ATWATER,
  FATORES_ATIVIDADE,
  LABELS_ATIVIDADE,
  LABELS_FORMULA,
  LABELS_OBJETIVO,
  MACROS_POR_OBJETIVO,
  calcularNutricao,
  type ResultadoNutricionalDetalhado,
} from '@/lib/nutrition/calculations'
import {
  cn,
  formatInteger,
  formatKcal,
  formatNumber,
  formatPercentage,
} from '@/lib/utils'
import type {
  FormulaTmb,
  NivelAtividade,
  Objetivo,
  Sexo,
} from '@/types/nutrition'

/* =========================================================
   HELPERS
   ========================================================= */

function parseNumero(value: string): number | null {
  const trimmed = value.trim().replace(',', '.')
  if (!trimmed) return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

function formatarAjuste(valor: number): string {
  if (valor === 0) return 'Sem ajuste'
  return `${valor > 0 ? '+' : ''}${formatInteger(valor)} kcal`
}

function tomImc(classificacao: string): BadgeTone {
  if (classificacao.startsWith('Eutrofia')) return 'success'
  if (classificacao === 'Sem classificação') return 'neutral'
  if (classificacao === 'Baixo peso' || classificacao === 'Sobrepeso') {
    return 'alert'
  }
  return 'error'
}

const OBJETIVOS: Objetivo[] = [
  'emagrecimento',
  'hipertrofia',
  'manutencao',
  'reeducacao_alimentar',
  'performance',
]

const NIVEIS: NivelAtividade[] = [
  'sedentario',
  'leve',
  'moderado',
  'intenso',
  'muito_intenso',
]

const FORMULAS: FormulaTmb[] = ['mifflin_st_jeor', 'harris_benedict']

const DEFAULTS = {
  peso: '70',
  altura: '170',
  idade: '30',
  sexo: 'feminino' as Sexo,
  objetivo: 'manutencao' as Objetivo,
  nivel: 'moderado' as NivelAtividade,
  formula: 'mifflin_st_jeor' as FormulaTmb,
  ajuste: '',
  percentual: false,
  pctProteina: '25',
  pctCarboidrato: '45',
  pctGordura: '30',
}

/* =========================================================
   SUBCOMPONENTES
   ========================================================= */

function MetricCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  badge,
}: {
  label: string
  value: string
  unit?: string
  hint: string
  icon: typeof Scale
  badge?: { label: string; tone: BadgeTone }
}) {
  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="nutri-label">{label}</p>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-nutri-surface text-nutri-primary">
            <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          </span>
        </div>
        <p className="mt-2 flex items-baseline gap-1 text-2xl font-bold tracking-[-0.02em] tabular-nums text-nutri-text">
          {value}
          {unit ? (
            <span className="text-xs font-semibold text-nutri-muted">{unit}</span>
          ) : null}
        </p>
        {badge ? (
          <Badge tone={badge.tone} className="mt-2">
            {badge.label}
          </Badge>
        ) : null}
        <p className="mt-1.5 text-[11px] leading-snug text-nutri-muted">{hint}</p>
      </CardContent>
    </Card>
  )
}

function MacroRow({
  nome,
  gramas,
  kcal,
  percentual,
  cor,
  minimo,
}: {
  nome: string
  gramas: number
  kcal: number
  percentual: number
  cor: string
  minimo: string
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-nutri-text">{nome}</span>
          <span className="text-[11px] tabular-nums text-nutri-muted">{minimo}</span>
        </div>
        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-sm font-bold text-nutri-text">
            {formatNumber(gramas)} g
          </span>
          <span className="text-[11px] text-nutri-muted">
            {formatInteger(kcal)} kcal · {formatPercentage(percentual)}
          </span>
        </div>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-nutri-bg">
        <div
          className={cn('h-full rounded-full transition-all duration-500', cor)}
          style={{ width: `${Math.min(100, Math.max(0, percentual))}%` }}
        />
      </div>
    </div>
  )
}

/* =========================================================
   CALCULADORA
   ========================================================= */

export function NutritionCalculator() {
  const [peso, setPeso] = useState(DEFAULTS.peso)
  const [altura, setAltura] = useState(DEFAULTS.altura)
  const [idade, setIdade] = useState(DEFAULTS.idade)
  const [sexo, setSexo] = useState<Sexo>(DEFAULTS.sexo)
  const [objetivo, setObjetivo] = useState<Objetivo>(DEFAULTS.objetivo)
  const [nivel, setNivel] = useState<NivelAtividade>(DEFAULTS.nivel)
  const [formula, setFormula] = useState<FormulaTmb>(DEFAULTS.formula)
  const [ajuste, setAjuste] = useState(DEFAULTS.ajuste)
  const [modoPercentual, setModoPercentual] = useState(DEFAULTS.percentual)
  const [pctProteina, setPctProteina] = useState(DEFAULTS.pctProteina)
  const [pctCarboidrato, setPctCarboidrato] = useState(DEFAULTS.pctCarboidrato)
  const [pctGordura, setPctGordura] = useState(DEFAULTS.pctGordura)

  const somaPercentual =
    (parseNumero(pctProteina) ?? 0) +
    (parseNumero(pctCarboidrato) ?? 0) +
    (parseNumero(pctGordura) ?? 0)

  const percentualValido = Math.abs(somaPercentual - 100) <= 0.5

  const resultado = useMemo<ResultadoNutricionalDetalhado | null>(() => {
    const pesoNum = parseNumero(peso)
    const alturaNum = parseNumero(altura)
    const idadeNum = parseNumero(idade)

    if (pesoNum === null || alturaNum === null || idadeNum === null) return null
    if (pesoNum < 20 || alturaNum < 50 || idadeNum < 0) return null

    const ajusteNum = ajuste.trim() === '' ? undefined : parseNumero(ajuste)
    const percentual = modoPercentual
      ? {
          proteina: parseNumero(pctProteina) ?? 0,
          carboidrato: parseNumero(pctCarboidrato) ?? 0,
          gordura: parseNumero(pctGordura) ?? 0,
        }
      : undefined

    if (percentual && percentual.proteina + percentual.carboidrato + percentual.gordura <= 0) {
      return null
    }

    return calcularNutricao({
      peso_kg: pesoNum,
      altura_cm: alturaNum,
      idade: Math.round(idadeNum),
      sexo,
      objetivo,
      nivel_atividade: nivel,
      formula,
      ajuste_calorico_kcal: ajusteNum ?? undefined,
      percentual_macros: percentual,
    })
  }, [
    peso,
    altura,
    idade,
    sexo,
    objetivo,
    nivel,
    formula,
    ajuste,
    modoPercentual,
    pctProteina,
    pctCarboidrato,
    pctGordura,
  ])

  function restaurarPadroes() {
    setPeso(DEFAULTS.peso)
    setAltura(DEFAULTS.altura)
    setIdade(DEFAULTS.idade)
    setSexo(DEFAULTS.sexo)
    setObjetivo(DEFAULTS.objetivo)
    setNivel(DEFAULTS.nivel)
    setFormula(DEFAULTS.formula)
    setAjuste(DEFAULTS.ajuste)
    setModoPercentual(DEFAULTS.percentual)
    setPctProteina(DEFAULTS.pctProteina)
    setPctCarboidrato(DEFAULTS.pctCarboidrato)
    setPctGordura(DEFAULTS.pctGordura)
  }

  const maxTmb = resultado
    ? Math.max(resultado.tmb_mifflin, resultado.tmb_harris, 1)
    : 1

  const regraMacros = MACROS_POR_OBJETIVO[objetivo]
  const baseMacros =
    resultado?.metodo_macros === 'percentual' ? 'percentual definido' : null

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
      {/* ================= FORMULÁRIO ================= */}
      <Card className="lg:sticky lg:top-20">
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Dados do paciente</CardTitle>
            <p className="mt-1 text-sm text-nutri-muted">
              Ajuste os campos abaixo para atualizar os resultados.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={restaurarPadroes}
            className="shrink-0 gap-1.5"
            title="Restaurar valores de exemplo"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            Limpar
          </Button>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="peso">Peso (kg)</Label>
              <Input
                id="peso"
                type="number"
                inputMode="decimal"
                min={20}
                max={500}
                step={0.1}
                value={peso}
                onChange={(event) => setPeso(event.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="altura">Altura (cm)</Label>
              <Input
                id="altura"
                type="number"
                inputMode="decimal"
                min={50}
                max={280}
                step={0.1}
                value={altura}
                onChange={(event) => setAltura(event.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="idade">Idade (anos)</Label>
              <Input
                id="idade"
                type="number"
                inputMode="numeric"
                min={0}
                max={120}
                step={1}
                value={idade}
                onChange={(event) => setIdade(event.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <span className="block text-sm font-semibold text-nutri-text">
                Sexo biológico
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['feminino', 'masculino'] as const).map((valor) => (
                  <button
                    key={valor}
                    type="button"
                    aria-pressed={sexo === valor}
                    onClick={() => setSexo(valor)}
                    className={cn(
                      'h-11 rounded-control border text-sm font-semibold capitalize transition-[background-color,border-color,color,transform] duration-150 nutri-spring active:scale-[0.98]',
                      sexo === valor
                        ? 'border-nutri-primary bg-nutri-primary text-white shadow-xs'
                        : 'border-nutri-border bg-white text-nutri-muted hover:border-nutri-secondary hover:text-nutri-primary',
                    )}
                  >
                    {valor}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="objetivo">Objetivo clínico</Label>
            <Select
              id="objetivo"
              value={objetivo}
              onChange={(event) => setObjetivo(event.target.value as Objetivo)}
            >
              {OBJETIVOS.map((valor) => (
                <option key={valor} value={valor}>
                  {LABELS_OBJETIVO[valor]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nivel">Nível de atividade física</Label>
            <Select
              id="nivel"
              value={nivel}
              onChange={(event) =>
                setNivel(event.target.value as NivelAtividade)
              }
            >
              {NIVEIS.map((valor) => (
                <option key={valor} value={valor}>
                  {LABELS_ATIVIDADE[valor]} · {FATORES_ATIVIDADE[valor].fator.toFixed(3)}
                </option>
              ))}
            </Select>
            <p className="text-[11px] leading-snug text-nutri-muted">
              {FATORES_ATIVIDADE[nivel].descricao}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="formula">Fórmula de TMB</Label>
            <Select
              id="formula"
              value={formula}
              onChange={(event) =>
                setFormula(event.target.value as FormulaTmb)
              }
            >
              {FORMULAS.map((valor) => (
                <option key={valor} value={valor}>
                  {LABELS_FORMULA[valor]}
                </option>
              ))}
            </Select>
            <p className="text-[11px] leading-snug text-nutri-muted">
              A comparação entre as duas fórmulas aparece nos resultados.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ajuste">Ajuste calórico manual (kcal)</Label>
            <Input
              id="ajuste"
              type="number"
              inputMode="numeric"
              step={10}
              placeholder="Automático pelo objetivo"
              value={ajuste}
              onChange={(event) => setAjuste(event.target.value)}
              className="tabular-nums"
            />
            <p className="text-[11px] leading-snug text-nutri-muted">
              Deixe vazio para aplicar o ajuste padrão do objetivo e o piso
              clínico de segurança.
            </p>
          </div>

          <div className="rounded-xl border border-nutri-border bg-nutri-bg/60 p-3.5">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={modoPercentual}
                onChange={(event) => setModoPercentual(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-nutri-border text-nutri-primary accent-nutri-primary"
              />
              <span>
                <span className="block text-sm font-semibold text-nutri-text">
                  Personalizar macros em percentual
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-nutri-muted">
                  Sem esta opção, o padrão clínico usa g/kg de peso corporal.
                </span>
              </span>
            </label>

            {modoPercentual ? (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="pct-proteina" className="text-[11px]">
                      Proteína %
                    </Label>
                    <Input
                      id="pct-proteina"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={pctProteina}
                      onChange={(event) => setPctProteina(event.target.value)}
                      className="h-10 px-2.5 text-center tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pct-carbo" className="text-[11px]">
                      Carbo %
                    </Label>
                    <Input
                      id="pct-carbo"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={pctCarboidrato}
                      onChange={(event) =>
                        setPctCarboidrato(event.target.value)
                      }
                      className="h-10 px-2.5 text-center tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pct-gordura" className="text-[11px]">
                      Gordura %
                    </Label>
                    <Input
                      id="pct-gordura"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={pctGordura}
                      onChange={(event) => setPctGordura(event.target.value)}
                      className="h-10 px-2.5 text-center tabular-nums"
                    />
                  </div>
                </div>
                <p
                  className={cn(
                    'text-[11px] font-medium tabular-nums',
                    percentualValido ? 'text-nutri-success' : 'text-nutri-alert',
                  )}
                >
                  Soma atual: {formatNumber(somaPercentual)}%
                  {percentualValido
                    ? ': distribuição válida.'
                    : ': ajuste para totalizar 100%.'}
                </p>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* ================= RESULTADOS ================= */}
      <div className="space-y-5" aria-live="polite">
        {resultado ? (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="IMC"
                value={formatNumber(resultado.imc)}
                unit="kg/m²"
                hint="Peso dividido pela altura ao quadrado."
                icon={Scale}
                badge={{
                  label: resultado.classificacao_imc,
                  tone: tomImc(resultado.classificacao_imc),
                }}
              />
              <MetricCard
                label="TMB"
                value={formatInteger(resultado.tmb)}
                unit="kcal"
                hint={LABELS_FORMULA[resultado.formula_utilizada]}
                icon={Flame}
              />
              <MetricCard
                label="GET"
                value={formatInteger(resultado.get_kcal)}
                unit="kcal"
                hint={`Fator de atividade × ${resultado.fator_atividade.toFixed(3)}`}
                icon={Activity}
              />
              <MetricCard
                label="Meta calórica"
                value={formatInteger(resultado.meta_calorica_kcal)}
                unit="kcal"
                hint={
                  resultado.ajuste_manual
                    ? `Ajuste manual de ${formatarAjuste(resultado.ajuste_aplicado_kcal)}`
                    : resultado.piso_calorico_aplicado
                      ? `Piso clínico de ${formatInteger(resultado.meta_calorica_kcal)} kcal aplicado`
                      : `Ajuste padrão · ${formatarAjuste(resultado.ajuste_aplicado_kcal)}`
                }
                icon={Target}
              />
            </section>

            <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
              {/* Comparação de fórmulas */}
              <Card>
                <CardHeader>
                  <CardTitle>Comparação de fórmulas</CardTitle>
                  <p className="mt-1 text-sm text-nutri-muted">
                    Taxa metabólica basal pelas duas equações clínicas.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(
                    [
                      {
                        chave: 'mifflin_st_jeor' as FormulaTmb,
                        valor: resultado.tmb_mifflin,
                        cor: 'bg-nutri-primary',
                      },
                      {
                        chave: 'harris_benedict' as FormulaTmb,
                        valor: resultado.tmb_harris,
                        cor: 'bg-nutri-secondary',
                      },
                    ] as const
                  ).map((item) => {
                    const ativa = resultado.formula_utilizada === item.chave
                    const largura = Math.min(
                      100,
                      Math.max(4, (item.valor / maxTmb) * 100),
                    )

                    return (
                      <div key={item.chave} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-semibold text-nutri-text">
                            {LABELS_FORMULA[item.chave]}
                            {ativa ? (
                              <Badge tone="primary">Em uso</Badge>
                            ) : null}
                          </span>
                          <span className="text-sm font-bold tabular-nums text-nutri-text">
                            {formatKcal(item.valor)}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-nutri-bg">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-500',
                              item.cor,
                              ativa ? 'opacity-100' : 'opacity-45',
                            )}
                            style={{ width: `${largura}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}

                  <p className="rounded-lg bg-nutri-bg/70 px-3 py-2 text-[11px] leading-snug text-nutri-muted">
                    Diferença entre as fórmulas:{' '}
                    <strong className="font-semibold tabular-nums text-nutri-text">
                      {formatKcal(
                        Math.abs(resultado.tmb_mifflin - resultado.tmb_harris),
                      )}
                    </strong>
                    . A fórmula selecionada define o GET e as metas.
                  </p>
                </CardContent>
              </Card>

              {/* Composição da meta */}
              <Card>
                <CardHeader>
                  <CardTitle>Composição da meta</CardTitle>
                  <p className="mt-1 text-sm text-nutri-muted">
                    Do gasto energético à meta final.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-nutri-muted">Gasto energético total</span>
                    <span className="font-semibold tabular-nums text-nutri-text">
                      {formatKcal(resultado.get_kcal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-nutri-muted">
                      Ajuste ({resultado.ajuste_manual ? 'manual' : LABELS_OBJETIVO[objetivo]})
                    </span>
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        resultado.ajuste_aplicado_kcal < 0
                          ? 'text-nutri-error'
                          : resultado.ajuste_aplicado_kcal > 0
                            ? 'text-nutri-success'
                            : 'text-nutri-text',
                      )}
                    >
                      {formatarAjuste(resultado.ajuste_aplicado_kcal)}
                    </span>
                  </div>
                  <div className="h-px bg-nutri-border" />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-nutri-text">
                      Meta calórica diária
                    </span>
                    <span className="text-lg font-bold tracking-[-0.02em] tabular-nums text-nutri-primary">
                      {formatKcal(resultado.meta_calorica_kcal)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge tone="neutral">
                      Método:{' '}
                      {resultado.metodo_macros === 'percentual'
                        ? 'percentual'
                        : 'g/kg'}
                    </Badge>
                    {resultado.piso_calorico_aplicado ? (
                      <Badge tone="alert">Piso clínico</Badge>
                    ) : null}
                    {resultado.fallback_percentual_aplicado ? (
                      <Badge tone="ai">Fallback percentual</Badge>
                    ) : null}
                  </div>

                  {resultado.piso_calorico_aplicado ? (
                    <p className="flex items-start gap-1.5 rounded-lg bg-[#fef3c7]/70 px-3 py-2 text-[11px] leading-snug tabular-nums text-[#92400e]">
                      <Info
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                      O ajuste do objetivo levaria a meta abaixo do piso clínico
                      de segurança (1.200 kcal para mulheres e 1.500 kcal para
                      homens), por isso a meta foi elevada ao piso.
                    </p>
                  ) : null}

                  <p className="flex items-start gap-1.5 rounded-lg bg-nutri-surface/70 px-3 py-2 text-[11px] leading-snug tabular-nums text-nutri-muted">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-nutri-primary" strokeWidth={1.75} aria-hidden />
                    Fatores de Atwater: proteína {ATWATER.proteina} kcal/g,
                    carboidrato {ATWATER.carboidrato} kcal/g e gordura{' '}
                    {ATWATER.gordura} kcal/g.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Macronutrientes */}
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Macronutrientes e metas diárias</CardTitle>
                  <p className="mt-1 text-sm tabular-nums text-nutri-muted">
                    Distribuição calculada para{' '}
                    {formatKcal(resultado.meta_calorica_kcal)}.
                  </p>
                </div>
                <Badge tone="primary">
                  <Sparkles className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                  {resultado.metodo_macros === 'percentual'
                    ? 'Percentual'
                    : 'g/kg'}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-5">
                <MacroRow
                  nome="Proteínas"
                  gramas={resultado.meta_proteina_g}
                  kcal={resultado.kcal_proteina}
                  percentual={resultado.percentual_proteina}
                  cor="bg-nutri-primary"
                  minimo={
                    baseMacros ??
                    `${formatNumber(regraMacros.proteina_g_kg)} g/kg`
                  }
                />
                <MacroRow
                  nome="Carboidratos"
                  gramas={resultado.meta_carboidrato_g}
                  kcal={resultado.kcal_carboidrato}
                  percentual={resultado.percentual_carboidrato}
                  cor="bg-nutri-alert"
                  minimo={baseMacros ?? 'restante da meta'}
                />
                <MacroRow
                  nome="Gorduras"
                  gramas={resultado.meta_gordura_g}
                  kcal={resultado.kcal_gordura}
                  percentual={resultado.percentual_gordura}
                  cor="bg-nutri-ai"
                  minimo={
                    baseMacros ??
                    `${formatNumber(regraMacros.gordura_g_kg)} g/kg (mín. 20%)`
                  }
                />

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex items-center gap-3 rounded-xl border border-nutri-border bg-nutri-bg/60 px-3.5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-nutri-secondary">
                      <Wheat className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-nutri-muted">
                        Fibras
                      </p>
                      <p className="text-sm font-bold tabular-nums text-nutri-text">
                        {formatNumber(resultado.meta_fibra_g)} g
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-nutri-border bg-nutri-bg/60 px-3.5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0ea5e9]">
                      <Droplets className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-nutri-muted">
                        Hidratação
                      </p>
                      <p className="text-sm font-bold tabular-nums text-nutri-text">
                        {formatInteger(resultado.meta_agua_ml)} ml
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-nutri-border bg-nutri-bg/60 px-3.5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-nutri-primary">
                      <Calculator className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-nutri-muted">
                        Soma dos macros
                      </p>
                      <p className="text-sm font-bold tabular-nums text-nutri-text">
                        {formatKcal(
                          resultado.kcal_proteina +
                            resultado.kcal_carboidrato +
                            resultado.kcal_gordura,
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] leading-snug tabular-nums text-nutri-muted">
                  Fibras: 14 g por 1.000 kcal (mínimo de 25 g/dia). Hidratação:
                  35 ml/kg, arredondada de 50 em 50 ml.
                </p>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-nutri-surface text-nutri-primary">
                <Calculator className="h-7 w-7" strokeWidth={1.75} aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-nutri-text">
                  Preencha os dados para calcular
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-nutri-muted">
                  Informe peso, altura e idade válidos para visualizar IMC, TMB,
                  GET, metas calóricas e macronutrientes.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
