import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { EnvNotice } from '@/components/layout/EnvNotice'
import { MealPlanBuilder } from '@/components/planos/MealPlanBuilder'
import { obterPlanoCompleto } from '@/lib/planos/data'
import { createClient } from '@/lib/supabase/server'
import type { PerfilNutricionistaRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Montador de plano alimentar',
}

interface PlanoDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function PlanoDetailPage({ params }: PlanoDetailPageProps) {
  const { id } = await params
  const supabase = await createClient()

  if (!supabase) {
    return (
      <div className="space-y-5">
        <Link
          href="/planos"
          className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-muted transition-colors hover:text-nutri-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          Voltar para planos alimentares
        </Link>
        <EnvNotice />
      </div>
    )
  }

  const completo = await obterPlanoCompleto(supabase, id)
  if (!completo) notFound()

  let perfil: PerfilNutricionistaRow | null = null
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data } = await supabase
      .from('perfil_nutricionista')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    perfil = (data as PerfilNutricionistaRow | null) ?? null
  }

  return <MealPlanBuilder initialData={completo} perfil={perfil} />
}
