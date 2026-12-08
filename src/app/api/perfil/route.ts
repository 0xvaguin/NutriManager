import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'
import type { PerfilNutricionistaRow } from '@/types/database'

export const dynamic = 'force-dynamic'

const vazioParaNull = (value: unknown) => {
  if (typeof value === 'string' && value.trim() === '') return null
  return value
}

const perfilSchema = z.object({
  nome_completo: z
    .string()
    .trim()
    .min(2, 'O nome completo deve ter pelo menos 2 caracteres.'),
  instagram: z
    .string()
    .trim()
    .min(2, 'Informe o perfil do Instagram.'),
  crn: z.string().trim().min(2, 'Informe o registro CRN.'),
  especialidade: z
    .string()
    .trim()
    .min(2, 'Informe a especialidade.'),
  telefone_whatsapp: z.preprocess(
    vazioParaNull,
    z.string().trim().nullable().optional(),
  ),
  email_contato: z.preprocess(
    vazioParaNull,
    z.string().trim().email('Informe um e-mail válido.').nullable().optional(),
  ),
  formula_padrao: z.enum(['mifflin_st_jeor', 'harris_benedict']),
})

function defaultPerfil(userId: string): Omit<PerfilNutricionistaRow, 'id' | 'created_at' | 'updated_at'> {
  return {
    user_id: userId,
    nome_completo: process.env.NEXT_PUBLIC_NUTRI_NAME ?? 'Sabrina Sander',
    instagram: process.env.NEXT_PUBLIC_NUTRI_HANDLE ?? '@nutri.sabrinasander',
    crn: process.env.NEXT_PUBLIC_NUTRI_CRN ?? 'CRN-X 00000',
    especialidade: 'Nutrição Clínica e Comportamental',
    telefone_whatsapp: null,
    email_contato: null,
    formula_padrao: 'mifflin_st_jeor',
  }
}

/**
 * GET /api/perfil
 *
 * Retorna o perfil profissional da nutricionista autenticada ou defaults do sistema.
 */
export async function GET() {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { data, error } = await auth.supabase
    .from('perfil_nutricionista')
    .select('*')
    .eq('user_id', auth.userId)
    .maybeSingle()

  if (error) {
    console.error('[GET /api/perfil]', error)
    return NextResponse.json(
      { error: 'Não foi possível carregar o perfil profissional.' },
      { status: 500 },
    )
  }

  if (!data) {
    return NextResponse.json({
      perfil: defaultPerfil(auth.userId),
      salvo: false,
    })
  }

  return NextResponse.json({ perfil: data, salvo: true })
}

/**
 * PATCH /api/perfil
 *
 * Cria ou atualiza os dados profissionais da nutricionista autenticada.
 */
export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição inválido: envie um JSON válido.' },
      { status: 400 },
    )
  }

  const parsed = perfilSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados do perfil inválidos.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  const payload = {
    user_id: auth.userId,
    nome_completo: parsed.data.nome_completo,
    instagram: parsed.data.instagram,
    crn: parsed.data.crn,
    especialidade: parsed.data.especialidade,
    telefone_whatsapp: parsed.data.telefone_whatsapp ?? null,
    email_contato: parsed.data.email_contato ?? null,
    formula_padrao: parsed.data.formula_padrao,
  }

  const { data, error } = await auth.supabase
    .from('perfil_nutricionista')
    .upsert(payload, { onConflict: 'user_id' })
    .select('*')
    .single()

  if (error || !data) {
    console.error('[PATCH /api/perfil]', error)
    return NextResponse.json(
      { error: 'Não foi possível salvar as configurações do perfil.' },
      { status: 500 },
    )
  }

  return NextResponse.json({ perfil: data })
}
