import type { Metadata } from 'next'
import Link from 'next/link'

const SITE_DESCRIPTION =
  'FieldVoice is a hands-free voice inspection app for property & facilities teams. Walk the unit, talk, and turn findings into work orders before you reach the parking lot.'

export const metadata: Metadata = {
  title: 'Voice Property Inspection App | Hands-free Rental Inspections',
  description: SITE_DESCRIPTION,
  keywords: [
    'voice property inspection app',
    'hands-free rental inspection software',
    'property inspection work orders',
    'facilities inspection voice assistant',
  ],
  alternates: { canonical: '/voice-property-inspections' },
  openGraph: {
    title: 'Voice Property Inspection App',
    description: SITE_DESCRIPTION,
    type: 'website',
    url: '/voice-property-inspections',
  },
}

const FEATURES = [
  {
    title: 'Speak, don’t type',
    body: 'Dictate the unit and every finding while you walk. No clipboard, no forms, no second trip.',
  },
  {
    title: 'Findings become work orders',
    body: 'Actionable findings turn into drafted work orders with the right priority and location.',
  },
  {
    title: 'Nothing saves without you',
    body: 'Every inspection is read back on screen and by voice. Nothing commits until you confirm.',
  },
]

const FAQ = [
  {
    question: 'What is a voice property inspection app?',
    answer:
      'A voice property inspection app lets a field inspector dictate a unit inspection out loud and have it turned into structured findings and maintenance work orders, instead of filling in forms by hand.',
  },
  {
    question: 'How does FieldVoice turn speech into work orders?',
    answer:
      'You say the unit and each finding. FieldVoice drafts the inspection and proposed work orders, reads them back for review, and only saves them after you explicitly confirm.',
  },
  {
    question: 'Does anything get saved automatically?',
    answer:
      'No. The draft step writes nothing. An inspection and its work orders are created only when you tap Confirm (or say "confirm").',
  },
  {
    question: 'Is my company data isolated from other organizations?',
    answer:
      'Yes. Every record is scoped to your organization and isolation is enforced at the database layer, not just in the app.',
  },
]

export default function LandingPage() {
  const softwareLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'FieldVoice',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description: SITE_DESCRIPTION,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-16 px-6 py-16">
      <section className="flex flex-col items-center gap-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">
          Property &amp; facilities field ops
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          The hands-free field copilot for property inspections
        </h1>
        <p className="max-w-2xl text-lg text-muted">{SITE_DESCRIPTION}</p>
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center justify-center rounded-control bg-primary px-6 text-base font-semibold text-on-primary hover:bg-primary-hover"
        >
          Sign in to start
        </Link>
      </section>

      <section className="grid gap-6 sm:grid-cols-3">
        {FEATURES.map((feature) => (
          <div key={feature.title} className="rounded-card border border-border bg-surface p-6 shadow-card">
            <h2 className="text-lg font-semibold">{feature.title}</h2>
            <p className="mt-2 text-muted">{feature.body}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-2xl font-semibold">Frequently asked questions</h2>
        <dl className="flex flex-col gap-4">
          {FAQ.map((item) => (
            <div key={item.question} className="rounded-card border border-border bg-surface p-5 shadow-card">
              <dt className="font-semibold">{item.question}</dt>
              <dd className="mt-2 text-muted">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    </main>
  )
}
