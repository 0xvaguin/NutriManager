import { AlertTriangle, Database } from 'lucide-react'

interface EnvNoticeProps {
  title?: string
  description?: string
}

/**
 * Aviso exibido quando o Supabase ainda não está configurado.
 * Mantém as telas utilizáveis em build/preview sem `.env.local`.
 */
export function EnvNotice({
  title = 'Supabase ainda não configurado',
  description = 'Preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no arquivo .env.local para carregar os dados do consultório.',
}: EnvNoticeProps) {
  return (
    <div className="flex items-start gap-3 rounded-card border border-nutri-alert/25 bg-[#fef4db] px-4 py-3.5 text-sm text-[#9a4a07]">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-nutri-card">
        <Database className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      </span>
      <div>
        <p className="flex items-center gap-1.5 font-semibold">
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          {title}
        </p>
        <p className="mt-1 text-xs leading-relaxed">{description}</p>
      </div>
    </div>
  )
}
