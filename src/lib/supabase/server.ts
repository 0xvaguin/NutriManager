import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database'
import { getSupabasePublicEnv, getSupabaseServiceRoleKey } from './config'

/**
 * Cliente Supabase para Server Components, Server Actions e Route Handlers.
 *
 * Usa os cookies da requisição atual para manter a sessão autenticada.
 * Retorna `null` quando o ambiente não está configurado.
 */
export async function createClient(): Promise<SupabaseClient<Database> | null> {
  const env = getSupabasePublicEnv()
  if (!env) {
    return null
  }

  const cookieStore = await cookies()

  return createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // `setAll` é chamado a partir de um Server Component: os cookies
          // são somente leitura e a sessão é renovada pelo middleware.
        }
      },
    },
  })
}

/**
 * Cliente administrativo (service role) — usar apenas no servidor para
 * operações privilegiadas. Retorna `null` quando a chave não está configurada.
 */
export function createServiceRoleClient(): SupabaseClient<Database> | null {
  const env = getSupabasePublicEnv()
  const serviceRoleKey = getSupabaseServiceRoleKey()

  if (!env || !serviceRoleKey) {
    return null
  }

  return createSupabaseClient<Database>(env.url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
