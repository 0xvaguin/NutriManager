import type { Metadata } from 'next'
import { AtSign, Leaf, ShieldCheck, Sparkles } from 'lucide-react'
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
    icon: ShieldCheck,
    titulo: 'Prontuário seguro',
    descricao: 'Dados clínicos protegidos com autenticação Supabase.',
  },
  {
    icon: Sparkles,
    titulo: 'Planos com IA',
    descricao: 'Rascunhos de cardápio e substituições com recálculo TACO.',
  },
  {
    icon: Leaf,
    titulo: 'Identidade clínica',
    descricao: 'PDFs e resumos com a sua marca e @nutri.sabrinasander.',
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
      {/* Painel de marca */}
      <section className="relative hidden overflow-hidden bg-nutri-primary p-10 text-white lg:flex lg:flex-col xl:p-14">
        <div
          aria-hidden
          className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-nutri-secondary/25 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[#0f766e]/40 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />

        <div className="relative flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/20">
            <Leaf className="h-7 w-7 text-nutri-secondary" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-extrabold tracking-tight">{nutriName}</p>
            <p className="text-[11px] font-medium text-white/60">{nutriCrn}</p>
          </div>
        </div>

        <div className="relative mt-auto max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/80 ring-1 ring-white/15">
            <Sparkles className="h-3.5 w-3.5 text-nutri-secondary" aria-hidden />
            Nutrição clínica com inteligência
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-balance xl:text-[2.75rem]">
            Cuidado clínico com a leveza que o seu consultório merece.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Prontuário antropométrico, montador de planos alimentares, calculadora
            clínica e entrega profissional ao paciente — tudo em um só lugar.
          </p>

          <ul className="mt-8 space-y-3">
            {DESTAQUES.map((item) => (
              <li key={item.titulo} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <item.icon className="h-4 w-4 text-nutri-secondary" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{item.titulo}</p>
                  <p className="text-xs leading-relaxed text-white/60">{item.descricao}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-10 flex items-center gap-2 text-xs text-white/50">
          <AtSign className="h-3.5 w-3.5" aria-hidden />
          <span>{nutriHandle}</span>
        </div>
      </section>

      {/* Formulário */}
      <section className="flex flex-col justify-center bg-nutri-bg px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-nutri-primary">
              <Leaf className="h-6 w-6 text-nutri-secondary" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-nutri-text">
                {nutriName}
              </p>
              <p className="text-[11px] font-medium text-nutri-muted">{nutriCrn}</p>
            </div>
          </div>

          <div>
            <p className="nutri-label">Área da nutricionista</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-nutri-text sm:text-3xl">
              Bem-vinda de volta
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-nutri-muted">
              Acesse com o e-mail e a senha cadastrados para acompanhar seus
              pacientes e planos alimentares.
            </p>
          </div>

          <LoginForm redirectTo={redirectTo} />

          <div className="mt-8 border-t border-nutri-border pt-5 text-center text-xs text-nutri-muted">
            <p className="flex items-center justify-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-nutri-primary" aria-hidden />
              Acesso exclusivo e criptografado
            </p>
            <p className="mt-2">
              Problemas para entrar? Fale com o suporte administrativo do
              consultório.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] font-medium text-nutri-muted lg:hidden">
            <AtSign className="h-3.5 w-3.5" aria-hidden />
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
