import type { Metadata } from 'next'
import { AtSign, ClipboardList, Leaf, ShieldCheck, UtensilsCrossed } from 'lucide-react'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = {
  title: 'Entrar',
  description: 'Acesso restrito à nutricionista Sabrina Sander.',
}

const nutriName = process.env.NEXT_PUBLIC_NUTRI_NAME ?? 'Sabrina Sander'
const nutriHandle = process.env.NEXT_PUBLIC_NUTRI_HANDLE ?? '@nutri.sabrinasander'
const nutriCrn = process.env.NEXT_PUBLIC_NUTRI_CRN ?? 'CRN-X 00000'

const DESTAQUES = [
  {
    icon: ClipboardList,
    titulo: 'Prontuário clínico',
    descricao: 'Histórico de medidas, restrições, alergias e evolução em cada consulta.',
  },
  {
    icon: UtensilsCrossed,
    titulo: 'Cardápios com Tabela TACO',
    descricao: 'Porções e substituições calculadas automaticamente pela tabela oficial.',
  },
  {
    icon: Leaf,
    titulo: 'Entrega ao paciente',
    descricao: 'PDF organizado, impressão A4 limpa e resumo pronto para WhatsApp.',
  },
]

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>
}) {
  const params = await searchParams
  const requestedRedirect = params.redirectTo
  const redirectTo =
    requestedRedirect?.startsWith('/') && !requestedRedirect.startsWith('//')
      ? requestedRedirect
      : '/dashboard'

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Coluna editorial clínica */}
      <section className="hidden bg-nutri-primary p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
            <Leaf className="h-6 w-6 text-nutri-secondary" strokeWidth={1.75} aria-hidden />
          </span>
          <div>
            <p className="text-sm font-bold tracking-[-0.02em]">{nutriName}</p>
            <p className="text-[11px] font-medium tabular-nums text-white/65">{nutriCrn}</p>
          </div>
        </div>

        <div className="my-auto max-w-md py-12">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-white/65 uppercase">
            Consultório clínico
          </p>

          <h1 className="mt-3 text-4xl leading-[1.12] font-bold tracking-[-0.02em] text-balance xl:text-[2.625rem]">
            Atendimento clínico organizado do prontuário ao cardápio.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            Registre avaliações antropométricas, defina metas nutricionais e
            entregue planos alimentares prontos para a rotina do paciente.
          </p>

          <ul className="mt-9 space-y-4 border-t border-white/12 pt-7">
            {DESTAQUES.map((item) => (
              <li key={item.titulo} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <item.icon className="h-4 w-4 text-nutri-secondary" strokeWidth={1.75} aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{item.titulo}</p>
                  <p className="text-xs leading-relaxed text-white/65">{item.descricao}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/55">
          <AtSign className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          <span>{nutriHandle}</span>
        </div>
      </section>

      {/* Formulário */}
      <section className="flex flex-col justify-center bg-nutri-bg px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-nutri-primary">
              <Leaf className="h-6 w-6 text-nutri-secondary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <p className="text-sm font-bold tracking-[-0.02em] text-nutri-text">
                {nutriName}
              </p>
              <p className="text-[11px] font-medium tabular-nums text-nutri-muted">{nutriCrn}</p>
            </div>
          </div>

          <div className="rounded-card border border-nutri-border bg-nutri-card p-6 shadow-card sm:p-8">
            <div>
              <p className="nutri-label">Área da nutricionista</p>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-nutri-text sm:text-3xl">
                Bem-vinda de volta
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-nutri-muted">
                Entre com seu e-mail e senha para acessar os prontuários e
                planos do consultório.
              </p>
            </div>

            <LoginForm redirectTo={redirectTo} />

            <div className="mt-8 border-t border-nutri-border pt-5 text-center text-xs text-nutri-muted">
              <p className="flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-nutri-primary" strokeWidth={1.75} aria-hidden />
                Ambiente restrito da nutricionista
              </p>
              <p className="mt-2">
                Dificuldade para entrar? Fale com o suporte do consultório.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] font-medium text-nutri-muted lg:hidden">
            <AtSign className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            <a
              href="https://instagram.com/nutri.sabrinasander"
              target="_blank"
              rel="noreferrer"
              className="hover:text-nutri-primary"
            >
              {nutriHandle}
            </a>
          </div>
        </div>
      </section>

    </div>
  )
}
