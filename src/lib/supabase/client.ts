'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { getSupabasePublicEnv } from './config'

let browserClient: SupabaseClient<Database> | null = null

/**
 * Cria (ou reutiliza) o cliente Supabase no browser.
 *
 * Retorna `null` quando as variáveis públicas ainda não estão configuradas,
 * evitando que a UI quebre em ambientes sem `.env.local`.
 */
export function createClient(): SupabaseClient<Database> | null {
  if (browserClient) {
    return browserClient
  }

  const env = getSupabasePublicEnv()
  if (!env) {
    return null
  }

  browserClient = createBrowserClient<Database>(env.url, env.anonKey)
  return browserClient
}
