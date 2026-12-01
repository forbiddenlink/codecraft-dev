import '@/styles/globals.css'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import type { Metadata, Viewport } from 'next'
import { Chivo_Mono, Hanken_Grotesk, JetBrains_Mono } from 'next/font/google'
import { PostHogProvider } from '@/components/PostHogProvider'
import { SITE_URL } from '@/lib/siteUrl'
import { Providers } from '@/store/Providers'

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-hanken-grotesk',
  display: 'swap',
})

const chivoMono = Chivo_Mono({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-chivo-mono',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

const siteUrl = SITE_URL

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'CodeCraft: Galactic Developer',
    template: '%s | CodeCraft',
  },
  description: 'Build your space colony by writing real HTML and CSS.',
  applicationName: 'CodeCraft: Galactic Developer',
  manifest: '/manifest.json',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'CodeCraft: Galactic Developer',
    title: 'CodeCraft: Galactic Developer',
    description: 'Build your space colony by writing real HTML and CSS.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CodeCraft: Galactic Developer',
    description: 'Build your space colony by writing real HTML and CSS.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#16110d' },
    { media: '(prefers-color-scheme: dark)', color: '#16110d' },
  ],
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'CodeCraft: Galactic Developer',
    url: siteUrl,
    description:
      'Educational coding game where you build a space colony by writing real HTML and CSS.',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web',
  }

  return (
    <html
      lang="en"
      className={`${hankenGrotesk.variable} ${chivoMono.variable} ${jetbrainsMono.variable}`}
    >
      <body
        className={`${hankenGrotesk.className} bg-[rgb(var(--bg-base))] text-[rgb(var(--text-primary))] antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-black"
        >
          Skip to content
        </a>
        <Providers>
          <PostHogProvider>
            <div id="main-content">{children}</div>
          </PostHogProvider>
        </Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
