'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Copy, Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'

interface PacienteResumoOption {
  id: string
  nome: string
}

interface DuplicatePlanButtonProps {
  planoId: string
  planoTitulo: string
  pacienteId: string
  pacienteNome: string
  hasUnsavedChanges?: boolean
  variant?: ButtonProps['variant']
  size?: ButtonProps['size']
  label?: string
  className?: string
}

function sugerirTituloCopia(titulo: string): string {
  const limpo = titulo.trim()
  if (/\(cópia\)$/i.test(limpo)) return limpo
  return `${limpo} (cópia)`.slice(0, 160)
}

export function DuplicatePlanButton({
  planoId,
  planoTitulo,
  pacienteId,
  pacienteNome,
  hasUnsavedChanges = false,
  variant = 'outline',
  size = 'sm',
  label = 'Duplicar',
  className,
}: DuplicatePlanButtonProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [titulo, setTitulo] = useState(() => sugerirTituloCopia(planoTitulo))
  const [destinoPacienteId, setDestinoPacienteId] = useState(pacienteId)
  const [pacientes, setPacientes] = useState<PacienteResumoOption[]>([
    { id: pacienteId, nome: pacienteNome },
  ])
  const [loadingPacientes, setLoadingPacientes] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    setTitulo(sugerirTituloCopia(planoTitulo))
    setDestinoPacienteId(pacienteId)
    setErro(null)

    const controller = new AbortController()
    setLoadingPacientes(true)

    fetch('/api/pacientes?status=ativo', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { pacientes?: PacienteResumoOption[] } | null) => {
        if (!json?.pacientes || json.pacientes.length === 0) return
        const lista = json.pacientes.map((p) => ({ id: p.id, nome: p.nome }))
        if (!lista.some((p) => p.id === pacienteId)) {
          lista.unshift({ id: pacienteId, nome: pacienteNome })
        }
        setPacientes(lista)
      })
      .catch(() => {
        // Mantém o paciente original selecionado se a lista não carregar.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPacientes(false)
      })

    return () => controller.abort()
  }, [open, planoTitulo, pacienteId, pacienteNome])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (titulo.trim().length < 2) {
      setErro('O título da cópia deve ter pelo menos 2 caracteres.')
      return
    }

    setSubmitting(true)
    setErro(null)

    try {
      const response = await fetch(`/api/planos/${planoId}/duplicar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paciente_id: destinoPacienteId,
          titulo: titulo.trim(),
        }),
      })

      const json = (await response.json().catch(() => null)) as
        | { plano?: { id: string }; error?: string }
        | null

      if (!response.ok || !json?.plano?.id) {
        setErro(json?.error ?? 'Não foi possível duplicar este plano.')
        return
      }

      setOpen(false)
      router.push(`/planos/${json.plano.id}`)
      router.refresh()
    } catch {
      setErro('Falha de conexão ao duplicar o plano.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        className={className}
        title="Duplicar plano alimentar"
      >
        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        {label ? <span>{label}</span> : null}
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Duplicar plano alimentar"
        description="Cria uma cópia em rascunho com todas as refeições, porções e substituições."
        maxWidth="md"
        disableClose={submitting}
        footer={
          <>
            <span className="text-[11px] text-nutri-muted">
              A cópia inicia com a data de hoje e status rascunho.
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOpen(false)}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form={`duplicar-plano-${planoId}`}
                size="sm"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} aria-hidden />
                    Duplicando...
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                    Criar cópia
                  </>
                )}
              </Button>
            </div>
          </>
        }
      >
        <form
          id={`duplicar-plano-${planoId}`}
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {hasUnsavedChanges && (
            <div className="flex items-start gap-2 rounded-xl border border-nutri-alert/25 bg-[#fef4db] px-3.5 py-2.5 text-xs text-[#9a4a07]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
              <span>
                Existem alterações não salvas neste plano. A cópia usará a última
                versão salva.
              </span>
            </div>
          )}

          {erro && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-nutri-error/30 bg-[#fde8e8] px-3.5 py-2.5 text-xs text-[#991b1b]"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
              <span>{erro}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor={`dup-titulo-${planoId}`}>Título da cópia</Label>
            <Input
              id={`dup-titulo-${planoId}`}
              value={titulo}
              onChange={(event) => setTitulo(event.target.value)}
              maxLength={160}
              required
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`dup-paciente-${planoId}`}>Paciente de destino</Label>
            <Select
              id={`dup-paciente-${planoId}`}
              value={destinoPacienteId}
              onChange={(event) => setDestinoPacienteId(event.target.value)}
              disabled={submitting || loadingPacientes}
            >
              {pacientes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                  {p.id === pacienteId ? ' (atual)' : ''}
                </option>
              ))}
            </Select>
          </div>
        </form>
      </Dialog>
    </>
  )
}
