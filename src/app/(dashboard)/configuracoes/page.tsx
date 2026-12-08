import type { Metadata } from 'next'
import {
  PerfilForm,
  type PerfilFormValues,
} from '@/components/configuracoes/PerfilForm'
import { EnvNotice } from '@/components/layout/EnvNotice'
import { createClient } from '@/lib/supabase/server'
import type { PerfilNutricionistaRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Configurações',
}

function getDefaultPerfilValues(): PerfilFormValues {
  return {
    nome_completo: process.env.NEXT_PUBLIC_NUTRI_NAME ?? 'Sabrina Sander',
    instagram: process.env.NEXT_PUBLIC_NUTRI_HANDLE ?? '@nutri.sabrinasander',
    crn: process.env.NEXT_PUBLIC_NUTRI_CRN ?? 'CRN-X 00000',
    especialidade: 'Nutrição Clínica e Comportamental',
    telefone_whatsapp: null,
    email_contato: null,
    formula_padrao: 'mifflin_st_jeor',
  }
}

export default async function ConfiguracoesPage() {
  const supabase = await createClient()

  if (!supabase) {
    return (
      <div className="space-y-6">
        <EnvNotice />
      </div>
    )
  }

  let initialPerfil = getDefaultPerfilValues()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data } = await supabase
      .from('perfil_nutricionista')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (data) {
      const row = data as PerfilNutricionistaRow
      initialPerfil = {
        nome_completo: row.nome_completo,
        instagram: row.instagram,
        crn: row.crn,
        especialidade: row.especialidade,
        telefone_whatsapp: row.telefone_whatsapp,
        email_contato: row.email_contato,
        formula_padrao: row.formula_padrao,
      }
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-nutri-text">
            Perfil da nutricionista
          </h2>
          <p className="mt-1 text-sm text-nutri-muted">
            Personalize seus dados profissionais e a fórmula padrão usada nas
            avaliações.
          </p>
        </div>
        <p className="text-xs font-medium text-nutri-muted">
          {initialPerfil.instagram}
        </p>
      </div>

      <PerfilForm initialPerfil={initialPerfil} />
    </div>
  )
}
