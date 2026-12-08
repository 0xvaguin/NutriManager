'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DeletePatientButtonProps {
  pacienteId: string
  pacienteNome: string
}

/** Exclusão de prontuário com confirmação em duas etapas. */
export function DeletePatientButton({
  pacienteId,
  pacienteNome,
}: DeletePatientButtonProps) {
  const router = useRouter()
  const [confirmando, setConfirmando] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function excluir() {
    setLoading(true)
    setError(null)

    try {
      const resposta = await fetch(`/api/pacientes/${pacienteId}`, {
        method: 'DELETE',
      })
      const json = (await resposta.json().catch(() => null)) as
        | { error?: string }
        | null

      if (!resposta.ok) {
        setError(json?.error ?? 'Não foi possível excluir o paciente.')
        return
      }

      router.push('/pacientes')
      router.refresh()
    } catch {
      setError('Falha de conexão ao excluir o paciente.')
    } finally {
      setLoading(false)
    }
  }

  if (!confirmando) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setConfirmando(true)}
        className="text-nutri-error hover:border-nutri-error hover:text-nutri-error"
      >
        <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        Excluir
      </Button>
    )
  }

  return (
    <div className="w-full rounded-xl border border-nutri-error/30 bg-[#fef2f2] p-3 text-left">
      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-nutri-error">
        <AlertTriangle
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          strokeWidth={1.75}
          aria-hidden
        />
        Excluir <strong>{pacienteNome}</strong>? Avaliações e planos também
        serão removidos. Esta ação não pode ser desfeita.
      </p>

      {error && <p className="mt-2 text-xs text-nutri-error">{error}</p>}

      <div className="mt-2 flex items-center gap-2">
        <Button variant="danger" size="sm" onClick={excluir} disabled={loading}>
          {loading ? (
            <>
              <Loader2
                className="h-3.5 w-3.5 animate-spin"
                strokeWidth={1.75}
                aria-hidden
              />
              Excluindo...
            </>
          ) : (
            'Confirmar exclusão'
          )}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setConfirmando(false)}
          disabled={loading}
        >
          Cancelar
        </Button>
      </div>
    </div>
  )
}
