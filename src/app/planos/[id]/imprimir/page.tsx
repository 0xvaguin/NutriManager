import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EnvNotice } from '@/components/layout/EnvNotice'
import { PrintActions } from '@/components/planos/PrintActions'
import {
  calcularTotaisItens,
  LABELS_OBJETIVO,
} from '@/lib/nutrition/calculations'
import { obterPlanoCompleto } from '@/lib/planos/data'
import { createClient } from '@/lib/supabase/server'
import { formatDate, formatInteger, formatNumber, todayISO } from '@/lib/utils'
import type { PerfilNutricionistaRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Impressão do plano alimentar',
}

interface ImprimirPlanoPageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ ocultarCalorias?: string }>
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const PERFIL_FALLBACK = {
  nome_completo: 'Sabrina Sander',
  instagram: '@nutri.sabrinasander',
  crn: 'CRN-X 00000',
  especialidade: 'Nutrição Clínica e Comportamental',
}

type PerfilImpressao = Pick<
  PerfilNutricionistaRow,
  'nome_completo' | 'instagram' | 'crn' | 'especialidade'
>

function formatarGramas(valor: number): string {
  return `${formatNumber(valor, Number.isInteger(valor) ? 0 : 1)} g`
}

export default async function ImprimirPlanoPage({
  params,
  searchParams,
}: ImprimirPlanoPageProps) {
  const supabase = await createClient()
  if (!supabase) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <EnvNotice />
      </div>
    )
  }

  const [{ id }, sp] = await Promise.all([params, searchParams])
  if (!UUID_REGEX.test(id)) {
    notFound()
  }

  const planoCompleto = await obterPlanoCompleto(supabase, id)
  if (!planoCompleto) {
    notFound()
  }

  let perfil: PerfilImpressao = PERFIL_FALLBACK
  try {
    const { data } = await supabase
      .from('perfil_nutricionista')
      .select('nome_completo, instagram, crn, especialidade')
      .maybeSingle()

    if (data) {
      const row = data as Partial<PerfilImpressao>
      perfil = {
        nome_completo: row.nome_completo || PERFIL_FALLBACK.nome_completo,
        instagram: row.instagram || PERFIL_FALLBACK.instagram,
        crn: row.crn || PERFIL_FALLBACK.crn,
        especialidade: row.especialidade || PERFIL_FALLBACK.especialidade,
      }
    }
  } catch {
    // Usa os dados clínicos padrão se o perfil não estiver preenchido.
  }

  const ocultarCalorias = sp.ocultarCalorias === '1'
  const { plano, paciente, refeicoes } = planoCompleto
  const dataEmissao = formatDate(todayISO())

  return (
    <div className="min-h-screen bg-nutri-bg pb-10 print:min-h-0 print:bg-white print:pb-0">
      <PrintActions planoId={plano.id} ocultarCalorias={ocultarCalorias} />

      <article className="mx-auto my-6 max-w-[210mm] overflow-hidden rounded-card border border-nutri-border bg-white shadow-card print:my-0 print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        {/* Cabeçalho clínico verde-sálvia */}
        <header className="bg-[#2D6A4F] px-8 py-6 text-white [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/80 uppercase">
                {perfil.instagram}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em]">
                {perfil.nome_completo}
              </h1>
              <p className="mt-0.5 text-sm tabular-nums text-white/90">
                {perfil.especialidade} · {perfil.crn}
              </p>
            </div>

            <div className="text-left text-xs tabular-nums text-white/85 sm:text-right">
              <p className="font-semibold text-white">Plano Alimentar</p>
              <p className="mt-0.5">Emitido em {dataEmissao}</p>
            </div>
          </div>
        </header>

        <div className="space-y-6 p-8 print:px-0 print:py-6">
          {/* Dados do paciente */}
          <section className="rounded-xl border border-nutri-border bg-nutri-bg/60 p-4 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-nutri-muted uppercase">
                  Paciente
                </p>
                <p className="mt-0.5 text-sm font-bold text-nutri-text">
                  {paciente.nome}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-nutri-muted uppercase">
                  Objetivo
                </p>
                <p className="mt-0.5 text-sm font-semibold text-nutri-text">
                  {LABELS_OBJETIVO[paciente.objetivo]}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-nutri-muted uppercase">
                  Período
                </p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-nutri-text">
                  {plano.data_inicio ? formatDate(plano.data_inicio) : '—'}
                  {plano.data_fim ? ` até ${formatDate(plano.data_fim)}` : ''}
                </p>
              </div>
            </div>
            <p className="mt-3 border-t border-nutri-border/70 pt-2.5 text-xs font-semibold text-nutri-primary">
              {plano.titulo}
            </p>
          </section>

          {/* Metas diárias */}
          {!ocultarCalorias && (
            <section className="avoid-break">
              <h2 className="mb-2.5 text-xs font-bold tracking-wider text-nutri-muted uppercase">
                Metas diárias
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                <div className="rounded-xl border border-nutri-border px-3 py-2.5">
                  <p className="text-[11px] text-nutri-muted">Calorias</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-nutri-primary">
                    {formatInteger(plano.meta_calorica_kcal)} kcal
                  </p>
                </div>
                <div className="rounded-xl border border-nutri-border px-3 py-2.5">
                  <p className="text-[11px] text-nutri-muted">Proteínas</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-nutri-text">
                    {formatNumber(plano.meta_proteina_g, 0)} g
                  </p>
                </div>
                <div className="rounded-xl border border-nutri-border px-3 py-2.5">
                  <p className="text-[11px] text-nutri-muted">Carboidratos</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-nutri-text">
                    {formatNumber(plano.meta_carboidrato_g, 0)} g
                  </p>
                </div>
                <div className="rounded-xl border border-nutri-border px-3 py-2.5">
                  <p className="text-[11px] text-nutri-muted">Gorduras</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-nutri-text">
                    {formatNumber(plano.meta_gordura_g, 0)} g
                  </p>
                </div>
                <div className="rounded-xl border border-nutri-border px-3 py-2.5">
                  <p className="text-[11px] text-nutri-muted">Fibras</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-nutri-text">
                    {formatNumber(plano.meta_fibra_g, 0)} g
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Refeições */}
          <section className="space-y-4">
            {refeicoes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-nutri-border p-4 text-center text-sm text-nutri-muted">
                Nenhuma refeição cadastrada neste plano alimentar.
              </p>
            ) : (
              refeicoes.map((refeicao) => {
                const totaisRefeicao = calcularTotaisItens(refeicao.itens)
                return (
                  <div
                    key={refeicao.id}
                    className="avoid-break overflow-hidden rounded-xl border border-nutri-border"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-nutri-surface/75 px-4 py-2.5 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-[#2D6A4F] px-2 py-0.5 text-xs font-bold tabular-nums text-white [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                          {refeicao.horario}
                        </span>
                        <h3 className="text-sm font-bold text-nutri-text">
                          {refeicao.nome}
                        </h3>
                      </div>

                      {!ocultarCalorias && refeicao.itens.length > 0 && (
                        <p className="text-xs font-semibold tabular-nums text-nutri-primary">
                          {formatInteger(totaisRefeicao.calorias_kcal)} kcal · P{' '}
                          {formatNumber(totaisRefeicao.proteina_g, 0)}g · C{' '}
                          {formatNumber(totaisRefeicao.carboidrato_g, 0)}g · G{' '}
                          {formatNumber(totaisRefeicao.gordura_g, 0)}g
                        </p>
                      )}
                    </div>

                    {refeicao.itens.length === 0 ? (
                      <p className="px-4 py-3 text-xs text-nutri-muted">
                        Sem alimentos nesta refeição.
                      </p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-nutri-border/80 text-[11px] font-semibold text-nutri-muted uppercase">
                            <th className="px-4 py-2">Alimento</th>
                            <th className="px-3 py-2 whitespace-nowrap">
                              Quantidade
                            </th>
                            <th className="px-3 py-2">Medida caseira</th>
                            {!ocultarCalorias && (
                              <th className="px-4 py-2 text-right whitespace-nowrap">
                                Energia / Macros
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-nutri-border/60">
                          {refeicao.itens.map((item) => {
                            const substituicoes = Array.isArray(item.substituicoes)
                              ? item.substituicoes
                              : []
                            return (
                              <tr key={item.id} className="align-top">
                                <td className="px-4 py-2.5">
                                  <p className="font-semibold text-nutri-text">
                                    {item.alimento_nome}
                                  </p>
                                  {substituicoes.length > 0 && (
                                    <div className="mt-1 space-y-0.5 text-[11px] text-nutri-muted">
                                      {substituicoes.map((sub, idx) => (
                                        <p key={`${item.id}-sub-${idx}`} className="tabular-nums">
                                          <span className="font-semibold text-nutri-primary">
                                            Opção de troca:
                                          </span>{' '}
                                          {sub.alimento_nome} (
                                          {formatarGramas(sub.quantidade_g)}
                                          {sub.medida_caseira
                                            ? ` · ${sub.medida_caseira}`
                                            : ''}
                                          )
                                          {sub.motivo_equivalencia
                                            ? ` — ${sub.motivo_equivalencia}`
                                            : ''}
                                        </p>
                                      ))}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 font-medium whitespace-nowrap tabular-nums text-nutri-text">
                                  {formatarGramas(item.quantidade_g)}
                                </td>
                                <td className="px-3 py-2.5 text-nutri-muted">
                                  {item.medida_caseira || '—'}
                                </td>
                                {!ocultarCalorias && (
                                  <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums text-nutri-muted">
                                    <span className="font-semibold text-nutri-text">
                                      {formatInteger(item.calorias_kcal)} kcal
                                    </span>
                                    <span className="block text-[11px]">
                                      P {formatNumber(item.proteina_g, 1)}g · C{' '}
                                      {formatNumber(item.carboidrato_g, 1)}g · G{' '}
                                      {formatNumber(item.gordura_g, 1)}g
                                    </span>
                                  </td>
                                )}
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    )}

                    {refeicao.observacoes && (
                      <div className="border-t border-nutri-border/70 bg-nutri-bg/40 px-4 py-2 text-xs text-nutri-muted">
                        <span className="font-semibold text-nutri-text">
                          Observações:{' '}
                        </span>
                        {refeicao.observacoes}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </section>

          {/* Orientações gerais */}
          {plano.orientacoes_gerais && (
            <section className="avoid-break rounded-xl border border-nutri-border p-4">
              <h2 className="text-xs font-bold tracking-wider text-nutri-primary uppercase">
                Orientações gerais
              </h2>
              <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-nutri-text">
                {plano.orientacoes_gerais}
              </p>
            </section>
          )}

          {/* Rodapé */}
          <footer className="avoid-break border-t border-nutri-border pt-6 text-center">
            <div className="mx-auto mb-2 h-px w-56 bg-nutri-border" />
            <p className="text-xs font-bold text-nutri-text">
              {perfil.nome_completo} · {perfil.instagram}
            </p>
            <p className="mt-0.5 text-[11px] text-nutri-muted">
              {perfil.especialidade} · {perfil.crn}
            </p>
          </footer>
        </div>
      </article>
    </div>
  )
}
