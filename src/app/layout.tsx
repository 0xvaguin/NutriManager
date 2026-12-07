import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
})

const nutriName = process.env.NEXT_PUBLIC_NUTRI_NAME ?? 'Sabrina Sander'
const nutriHandle = process.env.NEXT_PUBLIC_NUTRI_HANDLE ?? '@nutri.sabrinasander'

export const metadata: Metadata = {
  title: {
    default: `${nutriName} — Nutrição Clínica`,
    template: `%s | ${nutriName}`,
  },
  description: `Plataforma clínica de gestão nutricional de ${nutriName} (${nutriHandle}). Prontuário, avaliações antropométricas, planos alimentares e acompanhamento.`,
  applicationName: 'Nutri Sabrina Sander',
  authors: [{ name: nutriName }],
  icons: {
    icon: '/logo-sabrina.svg',
    shortcut: '/logo-sabrina.svg',
    apple: '/logo-sabrina.svg',
  },
  openGraph: {
    title: `${nutriName} — Nutrição Clínica`,
    description: `Gestão nutricional clínica ${nutriHandle}`,
    locale: 'pt_BR',
    type: 'website',
  },
  robots: {
    index: false,
    follow: false,
  },
}

export const viewport: Viewport = {
  themeColor: '#2D6A4F',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${plusJakartaSans.variable} font-sans min-h-screen bg-nutri-bg text-nutri-text`}>
        {children}
      </body>
    </html>
  )
}
