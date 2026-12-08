import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { LABELS_OBJETIVO } from '@/lib/nutrition/calculations'
import {
  formatDate,
  formatInteger,
  formatNumber,
  slugify,
  todayISO,
} from '@/lib/utils'
import type {
  PacienteRow,
  PerfilNutricionistaRow,
  PlanoAlimentarRow,
} from '@/types/database'

export interface ExportRefeicao {
  nome: string
  horario: string
  observacoes?: string | null
  itens: Array<{
    alimento_nome: string
    quantidade_g: number
    medida_caseira?: string | null
    calorias_kcal: number
    proteina_g: number
    carboidrato_g: number
    gordura_g: number
    fibra_g?: number
    substituicoes?: Array<{
      alimento_nome: string
      quantidade_g: number
      medida_caseira?: string
      motivo_equivalencia?: string
    }>
  }>
}

export interface ExportPlanParams {
  plano: PlanoAlimentarRow
  paciente: PacienteRow
  refeicoes: ExportRefeicao[]
  perfil?: Partial<PerfilNutricionistaRow> | null
  ocultarCalorias?: boolean
}

const SAGE_GREEN: [number, number, number] = [45, 106, 79]
const SAGE_SURFACE: [number, number, number] = [238, 247, 241]
const BORDER_COLOR: [number, number, number] = [216, 228, 220]
const TEXT_DARK: [number, number, number] = [27, 42, 34]
const TEXT_MUTED: [number, number, number] = [92, 112, 102]

interface NutriProfileInfo {
  nome: string
  handle: string
  crn: string
  especialidade: string
  telefone: string | null
}

function resolveNutriProfile(
  perfil?: Partial<PerfilNutricionistaRow> | null,
): NutriProfileInfo {
  return {
    nome: perfil?.nome_completo?.trim() || 'Sabrina Sander',
    handle: perfil?.instagram?.trim() || '@nutri.sabrinasander',
    crn: perfil?.crn?.trim() || 'CRN-X 00000',
    especialidade:
      perfil?.especialidade?.trim() || 'Nutrição Clínica e Comportamental',
    telefone: perfil?.telefone_whatsapp?.trim() || null,
  }
}

function formatPeriodo(
  dataInicio: string | null | undefined,
  dataFim: string | null | undefined,
): string {
  if (dataInicio && dataFim) {
    return `${formatDate(dataInicio)} a ${formatDate(dataFim)}`
  }
  if (dataInicio) return `A partir de ${formatDate(dataInicio)}`
  if (dataFim) return `Até ${formatDate(dataFim)}`
  return 'Contínuo'
}

function formatSubstituicaoMedida(sub: {
  quantidade_g: number
  medida_caseira?: string
}): string {
  const qtd = `${formatNumber(sub.quantidade_g, 0)} g`
  return sub.medida_caseira?.trim() ? `${sub.medida_caseira.trim()} (${qtd})` : qtd
}

function getLastAutoTableFinalY(doc: jsPDF, fallback: number): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } }
  return withTable.lastAutoTable?.finalY ?? fallback
}

/**
 * Gera e faz o download do plano alimentar em PDF A4 institucional.
 */
export function exportMealPlanToPdf(params: ExportPlanParams): void {
  const {
    plano,
    paciente,
    refeicoes,
    perfil,
    ocultarCalorias = false,
  } = params

  const nutri = resolveNutriProfile(perfil)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 14
  const contentWidth = pageWidth - margin * 2

  // 1. Cabeçalho institucional verde-sálvia (#2D6A4F)
  const headerHeight = 30
  doc.setFillColor(...SAGE_GREEN)
  doc.rect(0, 0, pageWidth, headerHeight, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(`${nutri.nome} — Nutricionista`, margin, 11)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`${nutri.crn}  |  ${nutri.especialidade}`, margin, 17.5)

  const contatoLinha = nutri.telefone
    ? `${nutri.handle}  |  WhatsApp: ${nutri.telefone}`
    : nutri.handle
  doc.text(contatoLinha, margin, 23.5)

  doc.setFontSize(8.5)
  doc.text(`Emitido em ${formatDate(todayISO())}`, pageWidth - margin, 11, {
    align: 'right',
  })

  let y = headerHeight + 8

  // 2. Bloco do paciente e do plano
  doc.setFillColor(...SAGE_SURFACE)
  doc.setDrawColor(...BORDER_COLOR)
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD')

  doc.setTextColor(...TEXT_DARK)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text(plano.titulo, margin + 4, y + 6.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const objetivoLabel = LABELS_OBJETIVO[paciente.objetivo] ?? paciente.objetivo
  doc.text(`Paciente: ${paciente.nome}`, margin + 4, y + 13)
  doc.text(`Objetivo: ${objetivoLabel}`, margin + 4, y + 19)

  doc.text(
    `Período: ${formatPeriodo(plano.data_inicio, plano.data_fim)}`,
    pageWidth - margin - 4,
    y + 13,
    { align: 'right' },
  )

  y += 29

  // 3. Quadro de metas diárias
  if (!ocultarCalorias) {
    doc.setDrawColor(...BORDER_COLOR)
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'FD')

    const metas = [
      { label: 'Meta Calórica', value: `${formatInteger(plano.meta_calorica_kcal)} kcal` },
      { label: 'Proteínas', value: `${formatNumber(plano.meta_proteina_g, 1)} g` },
      { label: 'Carboidratos', value: `${formatNumber(plano.meta_carboidrato_g, 1)} g` },
      { label: 'Gorduras', value: `${formatNumber(plano.meta_gordura_g, 1)} g` },
      { label: 'Fibras', value: `${formatNumber(plano.meta_fibra_g, 1)} g` },
    ]
    const colWidth = contentWidth / metas.length

    metas.forEach((meta, index) => {
      const x = margin + index * colWidth + 3
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.setTextColor(...TEXT_MUTED)
      doc.text(meta.label, x, y + 6.5)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(...SAGE_GREEN)
      doc.text(meta.value, x, y + 13)
    })

    y += 24
  } else {
    doc.setDrawColor(...BORDER_COLOR)
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(margin, y, contentWidth, 14, 2, 2, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...SAGE_GREEN)
    doc.text(
      'Plano com foco qualitativo e comportamental (sem contagem calórica)',
      margin + 4,
      y + 6,
    )

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...TEXT_MUTED)
    doc.text(
      `Meta sugerida de fibras: ${formatNumber(plano.meta_fibra_g, 1)} g/dia — Priorize saciedade, ritmo alimentar e hidratação adequada.`,
      margin + 4,
      y + 11,
    )

    y += 19
  }

  // 4. Tabelas de refeições
  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 20) {
      doc.addPage()
      y = margin
    }
  }

  for (const refeicao of refeicoes) {
    ensureSpace(28)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10.5)
    doc.setTextColor(...SAGE_GREEN)
    doc.text(`${refeicao.horario} — ${refeicao.nome}`, margin, y)
    y += 4.5

    if (refeicao.observacoes?.trim()) {
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(8.5)
      doc.setTextColor(...TEXT_MUTED)
      const obsLines = doc.splitTextToSize(
        refeicao.observacoes.trim(),
        contentWidth,
      ) as string[]
      doc.text(obsLines, margin, y)
      y += obsLines.length * 3.8 + 1
    }

    const head = ocultarCalorias
      ? [['Alimento', 'Quantidade', 'Medida Caseira']]
      : [['Alimento', 'Quantidade', 'Medida Caseira', 'Kcal', 'P / C / G']]

    let subKcal = 0
    let subP = 0
    let subC = 0
    let subG = 0

    const body = refeicao.itens.map((item) => {
      subKcal += item.calorias_kcal
      subP += item.proteina_g
      subC += item.carboidrato_g
      subG += item.gordura_g

      const subsText = (item.substituicoes ?? [])
        .map(
          (sub) =>
            `\n↳ Subst.: ${sub.alimento_nome} (${formatSubstituicaoMedida(sub)})`,
        )
        .join('')

      const alimentoCell = `${item.alimento_nome}${subsText}`
      const qtdCell = `${formatNumber(item.quantidade_g, 0)} g`
      const medidaCell = item.medida_caseira?.trim() || '—'

      if (ocultarCalorias) {
        return [alimentoCell, qtdCell, medidaCell]
      }

      const kcalCell = `${formatInteger(item.calorias_kcal)} kcal`
      const macrosCell = `${formatNumber(item.proteina_g, 1)}g / ${formatNumber(item.carboidrato_g, 1)}g / ${formatNumber(item.gordura_g, 1)}g`
      return [alimentoCell, qtdCell, medidaCell, kcalCell, macrosCell]
    })

    const foot =
      !ocultarCalorias && refeicao.itens.length > 0
        ? [
            [
              'Subtotal da refeição',
              '',
              '',
              `${formatInteger(subKcal)} kcal`,
              `${formatNumber(subP, 1)}g / ${formatNumber(subC, 1)}g / ${formatNumber(subG, 1)}g`,
            ],
          ]
        : undefined

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 18 },
      head,
      body:
        body.length > 0
          ? body
          : [ocultarCalorias ? ['Nenhum alimento cadastrado', '—', '—'] : ['Nenhum alimento cadastrado', '—', '—', '—', '—']],
      foot,
      showFoot: 'lastPage',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 2.5,
        textColor: TEXT_DARK,
        lineColor: BORDER_COLOR,
        lineWidth: 0.2,
        valign: 'middle',
      },
      headStyles: {
        fillColor: SAGE_GREEN,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      footStyles: {
        fillColor: SAGE_SURFACE,
        textColor: TEXT_DARK,
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: [248, 251, 249],
      },
      columnStyles: ocultarCalorias
        ? {
            0: { cellWidth: 'auto' },
            1: { cellWidth: 28, halign: 'right' },
            2: { cellWidth: 48 },
          }
        : {
            0: { cellWidth: 'auto' },
            1: { cellWidth: 22, halign: 'right' },
            2: { cellWidth: 36 },
            3: { cellWidth: 22, halign: 'right' },
            4: { cellWidth: 38, halign: 'right' },
          },
    })

    y = getLastAutoTableFinalY(doc, y + 12) + 7
  }

  // 5. Orientações gerais
  if (plano.orientacoes_gerais?.trim()) {
    const orientacoesLines = doc.splitTextToSize(
      plano.orientacoes_gerais.trim(),
      contentWidth - 8,
    ) as string[]
    const boxHeight = Math.max(18, orientacoesLines.length * 4.2 + 12)

    ensureSpace(boxHeight + 4)

    doc.setFillColor(...SAGE_SURFACE)
    doc.setDrawColor(...BORDER_COLOR)
    doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(...SAGE_GREEN)
    doc.text('Orientações gerais', margin + 4, y + 6.5)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...TEXT_DARK)
    doc.text(orientacoesLines, margin + 4, y + 12)
  }

  // 6. Rodapé em todas as páginas
  const totalPages = doc.getNumberOfPages()
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page)
    doc.setDrawColor(...BORDER_COLOR)
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...TEXT_MUTED)
    doc.text(nutri.handle, margin, pageHeight - 7)
    doc.text(
      `Página ${page} de ${totalPages}`,
      pageWidth - margin,
      pageHeight - 7,
      { align: 'right' },
    )
  }

  const fileName = `plano-alimentar-${slugify(paciente.nome) || 'paciente'}-${todayISO()}.pdf`
  doc.save(fileName)
}

/**
 * Monta mensagem de texto organizada em pt-BR para compartilhamento via WhatsApp.
 */
export function buildWhatsAppPlanText(params: ExportPlanParams): string {
  const {
    plano,
    paciente,
    refeicoes,
    perfil,
    ocultarCalorias = false,
  } = params

  const nutri = resolveNutriProfile(perfil)
  const lines: string[] = [
    `*${plano.titulo}*`,
    `Paciente: ${paciente.nome}`,
  ]

  if (!ocultarCalorias) {
    lines.push(`Meta diária: ${formatInteger(plano.meta_calorica_kcal)} kcal`)
  }

  for (const refeicao of refeicoes) {
    lines.push('', `*${refeicao.horario} — ${refeicao.nome}*`)

    if (refeicao.observacoes?.trim()) {
      lines.push(`_${refeicao.observacoes.trim()}_`)
    }

    for (const item of refeicao.itens) {
      const medida = item.medida_caseira?.trim()
        ? ` (${item.medida_caseira.trim()})`
        : ''
      lines.push(
        `- ${item.alimento_nome}: ${formatNumber(item.quantidade_g, 0)}g${medida}`,
      )

      const primeiraSub = item.substituicoes?.[0]
      if (primeiraSub) {
        lines.push(
          `  ↳ Substituição: ${primeiraSub.alimento_nome} (${formatSubstituicaoMedida(primeiraSub)})`,
        )
      }
    }
  }

  if (plano.orientacoes_gerais?.trim()) {
    lines.push('', '*Orientações gerais*', plano.orientacoes_gerais.trim())
  }

  lines.push('', `${nutri.nome} | ${nutri.handle}`)

  return lines.join('\n')
}

/**
 * Gera URL `https://wa.me/...` pronta para envio do plano no WhatsApp do paciente.
 * Retorna `null` caso o telefone não tenha pelo menos 10 dígitos.
 */
export function buildWhatsAppShareUrl(params: ExportPlanParams): string | null {
  let digits = (params.paciente.telefone ?? '').replace(/\D/g, '')
  if (!digits || digits.length < 10) return null

  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(buildWhatsAppPlanText(params))}`
}
