import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EnvNotice } from '@/components/layout/EnvNotice'
import { PatientForm } from '@/components/pacientes/PatientForm'
import { createClient } from '@/lib/supabase/server'
import type { FormulaTmb } from '@/types/nutrition'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Novo paciente',
}

export default async function NovoPacientePage() {
  const supabase = await createClient()

  let defaultFormula: FormulaTmb = 'mifflin_st_jeor'

  if (supabase) {
    try {
      const { data } = await supabase
        .from('perfil_nutricionista')
        .select('formula_padrao')
        .maybeSingle()

      if (data?.formula_padrao) {
        defaultFormula = data.formula_padrao
      }
    } catch {
      // Perfil ainda não criado: mantém a fórmula padrão clínica.
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/pacientes"
            className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-muted transition-[transform,color] duration-150 nutri-spring hover:text-nutri-primary active:scale-[0.98]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            Voltar para pacientes
          </Link>
          <h2 className="mt-2 text-xl font-bold tracking-[-0.02em] text-nutri-text sm:text-2xl">
            Cadastrar novo paciente
          </h2>
          <p className="mt-1 text-sm text-nutri-muted">
            Preencha os dados clínicos e, se desejar, registre a primeira
            avaliação com cálculo automático de metas.
          </p>
        </div>

        <Link href="/pacientes">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Cancelar
          </Button>
        </Link>
      </div>

      {!supabase && <EnvNotice />}

      <PatientForm mode="create" defaultFormula={defaultFormula} />
    </div>
  )
}
