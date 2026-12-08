'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2, Save, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { LABELS_OBJETIVO } from '@/lib/nutrition/calculations'
import { todayISO } from '@/lib/utils'
import type { Objetivo } from '@/types/nutrition'

export interface PacientePlanoOption {
  id: string
  nome: string
  objetivo: Objetivo
  avaliacao_id: string | null
  tem_avaliacao: boolean
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g: number
}

interface NovoPlanoFormProps {
  pacientes: PacientePlanoOption[]
  initialPacienteId?: string
}

export function NovoPlanoForm({
  pacientes,
  initialPacienteId,
}: NovoPlanoFormProps) {
  const router = useRouter()

  const pacienteInicial =
    pacientes.find((p) => p.id === initialPacienteId) ?? pacientes[0]

  const [pacienteId, setPacienteId] = useState(pacienteInicial?.id ?? '')
  const [avaliacaoId, setAvaliacaoId] = useState<string | null>(
    pacienteInicial?.avaliacao_id ?? null,
  )
  const [titulo, setTitulo] = useState(
    pacienteInicial ? `Plano alimentar de ${pacienteInicial.nome}` : '',
  )
  const [status, setStatus] = useState<'rascunho' | 'ativo'>('rascunho')
  const [dataInicio, setDataInicio] = useState(() => todayISO())
  const [dataFim, setDataFim] = useState('')
  const [metaCalorica, setMetaCalorica] = useState(
    pacienteInicial ? String(pacienteInicial.meta_calorica_kcal) : '1800',
  )
  const [metaProteina, setMetaProteina] = useState(
    pacienteInicial ? String(pacienteInicial.meta_proteina_g) : '120',
  )
  const [metaCarboidrato, setMetaCarboidrato] = useState(
    pacienteInicial ? String(pacienteInicial.meta_carboidrato_g) : '180',
  )
  const [metaGordura, setMetaGordura] = useState(
    pacienteInicial ? String(pacienteInicial.meta_gordura_g) : '60',
  )
  const [metaFibra, setMetaFibra] = useState(
    pacienteInicial ? String(pacienteInicial.meta_fibra_g) : '25',
  )
  const [orientacoesGerais, setOrientacoesGerais] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (pacientes.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <EmptyState
            icon={Users}
            title="Nenhum paciente ativo cadastrado"
            description="Cadastre um paciente ativo primeiro para poder criar e personalizar um plano alimentar."
            action={{ href: '/pacientes/novo', label: 'Cadastrar paciente' }}
          />
        </CardContent>
      </Card>
    )
  }

  const pacienteSelecionado = pacientes.find((p) => p.id === pacienteId)

  function handlePacienteChange(novoId: string) {
    setPacienteId(novoId)
    const selecionado = pacientes.find((p) => p.id === novoId)
    if (!selecionado) return

    setAvaliacaoId(selecionado.avaliacao_id)
    setTitulo(`Plano alimentar de ${selecionado.nome}`)
    setMetaCalorica(String(selecionado.meta_calorica_kcal))
    setMetaProteina(String(selecionado.meta_proteina_g))
    setMetaCarboidrato(String(selecionado.meta_carboidrato_g))
    setMetaGordura(String(selecionado.meta_gordura_g))
    setMetaFibra(String(selecionado.meta_fibra_g))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const calorias = Math.round(Number(metaCalorica))
    const proteina = Number(metaProteina)
    const carboidrato = Number(metaCarboidrato)
    const gordura = Number(metaGordura)
    const fibra = Number(metaFibra)

    if (!pacienteId) {
      setError('Selecione um paciente.')
      return
    }
    if (titulo.trim().length < 2) {
      setError('O título deve ter pelo menos 2 caracteres.')
      return
    }
    if (
      !Number.isFinite(calorias) ||
      calorias <= 0 ||
      !Number.isFinite(proteina) ||
      proteina <= 0 ||
      !Number.isFinite(carboidrato) ||
      carboidrato <= 0 ||
      !Number.isFinite(gordura) ||
      gordura <= 0 ||
      !Number.isFinite(fibra) ||
      fibra < 0
    ) {
      setError('Verifique os valores das metas nutricionais.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/planos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paciente_id: pacienteId,
          avaliacao_id: avaliacaoId,
          titulo: titulo.trim(),
          status,
          data_inicio: dataInicio.trim() || null,
          data_fim: dataFim.trim() || null,
          meta_calorica_kcal: calorias,
          meta_proteina_g: proteina,
          meta_carboidrato_g: carboidrato,
          meta_gordura_g: gordura,
          meta_fibra_g: fibra,
          orientacoes_gerais: orientacoesGerais.trim() || null,
          criar_refeicoes_padrao: true,
        }),
      })

      const json = (await response.json()) as {
        error?: string
        plano?: { id: string }
      }

      if (!response.ok || !json.plano?.id) {
        setError(json.error ?? 'Não foi possível criar o plano alimentar.')
        setLoading(false)
        return
      }

      router.push(`/planos/${json.plano.id}`)
      router.refresh()
    } catch {
      setError('Erro de conexão ao salvar o plano. Tente novamente.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-card border border-nutri-error/25 bg-nutri-error/8 px-4 py-3 text-sm text-nutri-error"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Dados do plano</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="paciente_id">Paciente</Label>
            <Select
              id="paciente_id"
              value={pacienteId}
              onChange={(e) => handlePacienteChange(e.target.value)}
              required
            >
              {pacientes.map((paciente) => (
                <option key={paciente.id} value={paciente.id}>
                  {paciente.nome} ({LABELS_OBJETIVO[paciente.objetivo]})
                </option>
              ))}
            </Select>
            {pacienteSelecionado && (
              <p className="text-xs text-nutri-muted">
                {pacienteSelecionado.tem_avaliacao
                  ? 'Metas preenchidas automaticamente com base na última avaliação do paciente.'
                  : 'Paciente sem avaliação registrada: metas estimadas automaticamente pelo perfil clínico.'}
              </p>
            )}
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="titulo">Título do plano</Label>
            <Input
              id="titulo"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Plano alimentar, Fase 1"
              maxLength={160}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status inicial</Label>
            <Select
              id="status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value === 'ativo' ? 'ativo' : 'rascunho')
              }
            >
              <option value="rascunho">Rascunho</option>
              <option value="ativo">Ativo</option>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="data_inicio">Data de início</Label>
              <Input
                id="data_inicio"
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="data_fim">Data de término (opcional)</Label>
              <Input
                id="data_fim"
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Metas nutricionais diárias</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-2">
            <Label htmlFor="meta_calorica_kcal">Calorias (kcal)</Label>
            <Input
              id="meta_calorica_kcal"
              type="number"
              min={1}
              step={1}
              value={metaCalorica}
              onChange={(e) => setMetaCalorica(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta_proteina_g">Proteína (g)</Label>
            <Input
              id="meta_proteina_g"
              type="number"
              min={0.1}
              step={0.1}
              value={metaProteina}
              onChange={(e) => setMetaProteina(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta_carboidrato_g">Carboidrato (g)</Label>
            <Input
              id="meta_carboidrato_g"
              type="number"
              min={0.1}
              step={0.1}
              value={metaCarboidrato}
              onChange={(e) => setMetaCarboidrato(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta_gordura_g">Gordura (g)</Label>
            <Input
              id="meta_gordura_g"
              type="number"
              min={0.1}
              step={0.1}
              value={metaGordura}
              onChange={(e) => setMetaGordura(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta_fibra_g">Fibra (g)</Label>
            <Input
              id="meta_fibra_g"
              type="number"
              min={0}
              step={0.1}
              value={metaFibra}
              onChange={(e) => setMetaFibra(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Orientações gerais</CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <Textarea
            id="orientacoes_gerais"
            rows={4}
            value={orientacoesGerais}
            onChange={(e) => setOrientacoesGerais(e.target.value)}
            placeholder="Recomendações de hidratação, horários, preparo dos alimentos e observações clínicas..."
            maxLength={4000}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden />
          ) : (
            <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          )}
          {loading ? 'Criando plano...' : 'Criar plano e abrir montador'}
        </Button>
      </div>
    </form>
  )
}
