'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Eye, EyeOff, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PrintActionsProps {
  planoId: string
  ocultarCalorias: boolean
}

export function PrintActions({
  planoId,
  ocultarCalorias,
}: PrintActionsProps) {
  const router = useRouter()
  const [oculto, setOculto] = useState(ocultarCalorias)

  useEffect(() => {
    setOculto(ocultarCalorias)
  }, [ocultarCalorias])

  function handleToggle(proximo: boolean) {
    setOculto(proximo)
    const destino = proximo
      ? `/planos/${planoId}/imprimir?ocultarCalorias=1`
      : `/planos/${planoId}/imprimir`
    router.replace(destino, { scroll: false })
  }

  return (
    <div className="nutri-glass-chrome no-print sticky top-0 z-20 border-b border-nutri-border/80">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href={`/planos/${planoId}`}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Voltar ao montador
          </Button>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-control border border-nutri-border bg-nutri-card px-3 py-2 text-xs font-semibold text-nutri-text select-none transition-[transform,border-color] duration-150 nutri-spring hover:border-nutri-secondary active:scale-[0.98]">
            <input
              type="checkbox"
              checked={oculto}
              onChange={(e) => handleToggle(e.target.checked)}
              className="h-4 w-4 accent-nutri-primary"
            />
            {oculto ? (
              <EyeOff className="h-3.5 w-3.5 text-nutri-muted" strokeWidth={1.75} aria-hidden />
            ) : (
              <Eye className="h-3.5 w-3.5 text-nutri-muted" strokeWidth={1.75} aria-hidden />
            )}
            Ocultar calorias e macros
          </label>

          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Imprimir / Salvar PDF
          </Button>
        </div>
      </div>
    </div>
  )
}
