import 'server-only'

import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { createClient } from './server'

export interface ApiContext {
  supabase: SupabaseClient<Database>
  userId: string
}

export type ApiAuthResult =
  | ({ ok: true } & ApiContext)
  | { ok: false; response: NextResponse }

/**
 * Resolve o cliente Supabase e o usuário autenticado para um Route Handler.
 *
 * - Ambiente sem `.env.local` → 503 `{ error }`.
 * - Sessão ausente/expirada → 401 `{ error }`.
 */
export async function requireApiUser(): Promise<ApiAuthResult> {
  const supabase = await createClient()

  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no arquivo .env.local.',
        },
        { status: 503 },
      ),
    }
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Sessão não autenticada. Faça login novamente.' },
        { status: 401 },
      ),
    }
  }

  return { ok: true, supabase, userId: user.id }
}

/** Formata os erros do Zod no contrato `{ campo, mensagem }`. */
export function detalhesZod(error: {
  issues: Array<{ path: PropertyKey[]; message: string }>
}) {
  return error.issues.map((issue) => ({
    campo: issue.path.map(String).join('.'),
    mensagem: issue.message,
  }))
}
