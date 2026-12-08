'use client'

import { useEffect, useState } from 'react'
import { Check, FileDown, MessageCircle, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  buildWhatsAppPlanText,
  buildWhatsAppShareUrl,
  exportMealPlanToPdf,
  type ExportRefeicao,
} from '@/lib/pdf/export-plan-pdf'
import type {
  PacienteRow,
  PerfilNutricionistaRow,
  PlanoAlimentarRow,
} from '@/types/database'

interface ExportActionsProps {
  plano: PlanoAlimentarRow
  paciente: PacienteRow
  refeicoes: ExportRefeicao[]
  perfil?: Partial<PerfilNutricionistaRow> | null
}

export function ExportActions({
  plano,
  paciente,
  refeicoes,
  perfil,
}: ExportActionsProps) {
  const [ocultarCalorias, setOcultarCalorias] = useState(false)
  const [whatsappFeedback, setWhatsappFeedback] = useState<string | null>(null)

  useEffect(() => {
    if (!whatsappFeedback) return
    const timer = window.setTimeout(() => setWhatsappFeedback(null), 3000)
    return () => window.clearTimeout(timer)
  }, [whatsappFeedback])

  function handleDownloadPdf() {
    exportMealPlanToPdf({
      plano,
      paciente,
      refeicoes,
      perfil,
      ocultarCalorias,
    })
  }

  async function handleWhatsApp() {
    const params = { plano, paciente, refeicoes, perfil, ocultarCalorias }
    const url = buildWhatsAppShareUrl(params)

    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer')
      return
    }

    const texto = buildWhatsAppPlanText(params)
    try {
      await navigator.clipboard.writeText(texto)
      setWhatsappFeedback('Resumo copiado para WhatsApp!')
    } catch {
      setWhatsappFeedback('Não foi possível copiar o resumo.')
    }
  }

  const imprimirHref = `/planos/${plano.id}/imprimir${ocultarCalorias ? '?ocultarCalorias=1' : ''}`

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-control border border-nutri-border bg-nutri-card px-3 py-2 text-xs font-semibold text-nutri-text select-none transition-[transform,border-color] duration-150 nutri-spring hover:border-nutri-secondary/70 active:scale-[0.98]">
        <input
          type="checkbox"
          checked={ocultarCalorias}
          onChange={(event) => setOcultarCalorias(event.target.checked)}
          className="h-4 w-4 accent-nutri-primary"
        />
        Ocultar calorias para o paciente
      </label>

      <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
        <FileDown className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        Baixar PDF
      </Button>

      <a
        href={imprimirHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control border border-nutri-border bg-nutri-card px-3 text-sm font-semibold text-nutri-text transition-[transform,border-color,color] duration-150 nutri-spring hover:border-nutri-secondary hover:text-nutri-primary active:scale-[0.98]"
      >
        <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        Imprimir A4
      </a>

      <Button variant="secondary" size="sm" onClick={handleWhatsApp}>
        <MessageCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        WhatsApp
      </Button>

      {whatsappFeedback && (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#e7f6ec] px-2.5 py-1 text-xs font-semibold text-[#15803d]">
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          {whatsappFeedback}
        </span>
      )}
    </div>
  )
}
