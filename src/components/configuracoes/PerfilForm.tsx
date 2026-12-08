'use client'

import { useState, type FormEvent } from 'react'
import { CheckCircle2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { LABELS_FORMULA } from '@/lib/nutrition/calculations'
import type { FormulaTmb } from '@/types/nutrition'

export interface PerfilFormValues {
  nome_completo: string
  instagram: string
  crn: string
  especialidade: string
  telefone_whatsapp: string | null
  email_contato: string | null
  formula_padrao: FormulaTmb
}

interface PerfilFormProps {
  initialPerfil: PerfilFormValues
}

export function PerfilForm({ initialPerfil }: PerfilFormProps) {
  const [nomeCompleto, setNomeCompleto] = useState(initialPerfil.nome_completo)
  const [instagram, setInstagram] = useState(initialPerfil.instagram)
  const [crn, setCrn] = useState(initialPerfil.crn)
  const [especialidade, setEspecialidade] = useState(initialPerfil.especialidade)
  const [telefoneWhatsapp, setTelefoneWhatsapp] = useState(
    initialPerfil.telefone_whatsapp ?? '',
  )
  const [emailContato, setEmailContato] = useState(
    initialPerfil.email_contato ?? '',
  )
  const [formulaPadrao, setFormulaPadrao] = useState<FormulaTmb>(
    initialPerfil.formula_padrao,
  )

  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setErro(null)
    setSucesso(null)

    try {
      const response = await fetch('/api/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome_completo: nomeCompleto,
          instagram,
          crn,
          especialidade,
          telefone_whatsapp: telefoneWhatsapp || null,
          email_contato: emailContato || null,
          formula_padrao: formulaPadrao,
        }),
      })

      const json = (await response.json()) as {
        error?: string
        detalhes?: Array<{ campo: string; mensagem: string }>
        perfil?: PerfilFormValues
      }

      if (!response.ok) {
        const detalhe = json.detalhes?.[0]?.mensagem
        setErro(detalhe ?? json.error ?? 'Não foi possível salvar o perfil.')
        return
      }

      if (json.perfil) {
        setNomeCompleto(json.perfil.nome_completo)
        setInstagram(json.perfil.instagram)
        setCrn(json.perfil.crn)
        setEspecialidade(json.perfil.especialidade)
        setTelefoneWhatsapp(json.perfil.telefone_whatsapp ?? '')
        setEmailContato(json.perfil.email_contato ?? '')
        setFormulaPadrao(json.perfil.formula_padrao)
      }

      setSucesso('Configurações profissionais salvas com sucesso.')
    } catch {
      setErro('Erro de conexão ao salvar as configurações. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Identidade profissional</CardTitle>
          <p className="text-sm text-nutri-muted">
            Essas informações aparecem no cabeçalho dos planos alimentares em PDF
            e na assinatura das mensagens de WhatsApp.
          </p>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="nome_completo">Nome completo</Label>
              <Input
                id="nome_completo"
                name="nome_completo"
                value={nomeCompleto}
                onChange={(e) => setNomeCompleto(e.target.value)}
                placeholder="Sabrina Sander"
                required
                minLength={2}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="instagram">Instagram</Label>
              <Input
                id="instagram"
                name="instagram"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@nutri.sabrinasander"
                required
                minLength={2}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="crn">CRN</Label>
              <Input
                id="crn"
                name="crn"
                value={crn}
                onChange={(e) => setCrn(e.target.value)}
                placeholder="CRN-X 00000"
                className="tabular-nums"
                required
                minLength={2}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="especialidade">Especialidade</Label>
              <Input
                id="especialidade"
                name="especialidade"
                value={especialidade}
                onChange={(e) => setEspecialidade(e.target.value)}
                placeholder="Nutrição Clínica e Comportamental"
                required
                minLength={2}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="telefone_whatsapp">Telefone / WhatsApp</Label>
              <Input
                id="telefone_whatsapp"
                name="telefone_whatsapp"
                type="tel"
                value={telefoneWhatsapp}
                onChange={(e) => setTelefoneWhatsapp(e.target.value)}
                placeholder="(11) 99999-9999"
                className="tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email_contato">E-mail de contato</Label>
              <Input
                id="email_contato"
                name="email_contato"
                type="email"
                value={emailContato}
                onChange={(e) => setEmailContato(e.target.value)}
                placeholder="contato@sabrinasander.com.br"
              />
            </div>
          </div>

          <div className="max-w-sm space-y-1.5">
            <Label htmlFor="formula_padrao">Fórmula padrão de TMB</Label>
            <Select
              id="formula_padrao"
              name="formula_padrao"
              value={formulaPadrao}
              onChange={(e) => setFormulaPadrao(e.target.value as FormulaTmb)}
            >
              <option value="mifflin_st_jeor">
                {LABELS_FORMULA.mifflin_st_jeor}
              </option>
              <option value="harris_benedict">
                {LABELS_FORMULA.harris_benedict}
              </option>
            </Select>
          </div>

          {erro && (
            <div
              role="alert"
              className="rounded-control border border-nutri-error/25 bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
            >
              {erro}
            </div>
          )}

          {sucesso && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-control border border-nutri-secondary/30 bg-[#dcfce7] px-4 py-3 text-sm font-medium text-[#15803d]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
              <span>{sucesso}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              {saving ? 'Salvando...' : 'Salvar configurações'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
