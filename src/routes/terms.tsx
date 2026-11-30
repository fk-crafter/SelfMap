import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { Sparkles, ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export const Route = createFileRoute('/terms')({
  component: TermsOfServicePage,
})

function TermsOfServicePage() {
  const { t } = useTranslation()
  const router = useRouter()

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.history.back()
    } else {
      void router.navigate({ to: '/' })
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#001809] font-sans text-[#c9ebd0]">
      <div className="pointer-events-none absolute -left-40 top-24 z-0 h-150 w-150 rounded-full bg-[#e9c349] opacity-10 blur-[100px]" />

      <nav className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between border-b border-white/5 bg-[#001809]/95 px-6 py-4 backdrop-blur-xl md:px-12">
        <Link
          to="/"
          className="flex items-center gap-2 text-[#e9c349] transition-opacity hover:opacity-80"
        >
          <Sparkles className="h-5 w-5" />
          <span className="font-serif text-xl font-normal tracking-tight">
            SoulType
          </span>
        </Link>
        <button
          type="button"
          onClick={handleBack}
          className="flex cursor-pointer items-center gap-2 text-sm text-[#c8c5d0] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> {t('legal.back')}
        </button>
      </nav>

      <main className="prose prose-invert prose-headings:font-serif prose-headings:text-[#c9ebd0] prose-p:text-[#c8c5d0] prose-a:text-[#e9c349] relative z-10 mx-auto w-full max-w-4xl px-6 pb-32 pt-32 md:px-12">
        <h1 className="mb-2 text-4xl sm:text-5xl">{t('legal.termsTitle')}</h1>
        <p className="mb-10 text-sm opacity-60">{t('legal.lastUpdated')}</p>

        <section className="space-y-6">
          <h2>{t('legal.terms1Title')}</h2>
          <p>{t('legal.terms1Body')}</p>

          <h2>{t('legal.terms2Title')}</h2>
          <p>{t('legal.terms2Body')}</p>

          <h2>{t('legal.terms3Title')}</h2>
          <p>{t('legal.terms3Body')}</p>

          <h2>{t('legal.terms4Title')}</h2>
          <p>{t('legal.terms4Body')}</p>

          <h2>{t('legal.terms5Title')}</h2>
          <p>{t('legal.terms5Body')}</p>

          <h2>{t('legal.terms6Title')}</h2>
          <p>{t('legal.terms6Body')}</p>

          <h2>{t('legal.terms7Title')}</h2>
          <p>
            {t('legal.terms7Body')}{' '}
            <a href="mailto:khhfofo93@gmail.com">khhfofo93@gmail.com</a>.
          </p>
        </section>
      </main>
    </div>
  )
}
