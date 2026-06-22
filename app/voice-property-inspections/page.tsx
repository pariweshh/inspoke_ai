import type { Metadata } from 'next'
import Link from 'next/link'

const SITE_DESCRIPTION =
  'Walk the unit, speak, and Inspoke turns your inspection findings into work orders. Voice-first inspection software for property and facilities teams.'

export const metadata: Metadata = {
  title: 'Inspoke — Hands-Free Property & Facilities Inspections',
  description: SITE_DESCRIPTION,
  keywords: [
    'voice property inspection app',
    'hands-free rental inspection software',
    'property inspection work orders',
    'facilities inspection voice assistant',
  ],
  alternates: { canonical: '/voice-property-inspections' },
  openGraph: {
    title: 'Inspoke — Hands-Free Property & Facilities Inspections',
    description: SITE_DESCRIPTION,
    type: 'website',
    url: '/voice-property-inspections',
  },
}

const HOW_IT_WORKS = [
  {
    title: 'Walk and talk.',
    body:
      'Start an inspection and say what you see — "kitchen tap dripping, hallway smoke alarm missing a battery." Hands free, no typing.',
  },
  {
    title: 'Review the read-back.',
    body:
      'Inspoke turns your words into findings and drafts work orders for the ones that need fixing. You see and hear the summary before anything is saved.',
  },
  {
    title: "Confirm, and it's done.",
    body:
      "One tap saves the inspection and creates the work orders. The report's ready before you've left the unit.",
  },
]

const VALUE_PROPS = [
  {
    title: 'Built for hands-busy work.',
    body:
      "You're walking the unit, not the keyboard. Inspoke is voice-first, so the inspection happens while your hands and eyes are on the property.",
  },
  {
    title: 'Findings become work orders.',
    body:
      'Every issue you call out becomes a structured work order, prioritized and tied to the unit — not a note you have to re-type later.',
  },
  {
    title: 'Nothing saves without your say-so.',
    body:
      "Inspoke reads back exactly what it heard and waits for your confirmation. You're always in control of what gets recorded.",
  },
]

const FAQ = [
  {
    question: 'What is Inspoke?',
    answer:
      'Inspoke is a voice-first inspection app for property and facilities teams. You speak your walkthrough out loud and it turns your findings into work orders — no typing required.',
  },
  {
    question: 'Who is it for?',
    answer:
      'Small-to-mid residential property managers, facilities teams, and independent inspectors who run regular unit and property inspections.',
  },
  {
    question: 'How does the voice inspection work?',
    answer:
      'You start an inspection and describe what you see as you walk. Inspoke captures each finding, drafts work orders for the issues that need action, reads the summary back to you, and saves it only after you confirm.',
  },
  {
    question: 'Do I have to type anything?',
    answer:
      'No. Inspoke is built for hands-free use in the field. You speak; it handles the structured record and the work orders.',
  },
  {
    question: 'Does it create work orders automatically?',
    answer:
      'It drafts the work orders from your spoken findings and shows them to you first. Nothing is created until you explicitly confirm.',
  },
]

const CTA_CLASS =
  'inline-flex min-h-[44px] items-center justify-center rounded-control bg-primary px-6 text-base font-semibold text-on-primary hover:bg-primary-hover'
const CTA_SECONDARY_CLASS =
  'inline-flex min-h-[44px] items-center justify-center rounded-control border border-border bg-surface px-6 text-base font-semibold text-text hover:bg-bg'

export default function LandingPage() {
  const softwareLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Inspoke',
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
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-20 px-6 py-16">
      <section className="flex flex-col items-center gap-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Speak it into work orders.</h1>
        <p className="max-w-2xl text-lg text-muted">
          The hands-free inspection app for property and facilities teams. Walk a unit, speak, and
          Inspoke turns your findings into work orders — before you reach the car.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/register" className={CTA_CLASS}>
            Get started
          </Link>
          <a href="#how-it-works" className={CTA_SECONDARY_CLASS}>
            See how it works
          </a>
        </div>
      </section>

      <section id="how-it-works" className="flex flex-col gap-6 scroll-mt-16">
        <h2 className="text-2xl font-semibold">How it works</h2>
        <ol className="grid gap-6 sm:grid-cols-3">
          {HOW_IT_WORKS.map((step, index) => (
            <li key={step.title} className="rounded-card border border-border bg-surface p-6 shadow-card">
              <span className="text-sm font-semibold text-primary">Step {index + 1}</span>
              <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-6 sm:grid-cols-3">
        {VALUE_PROPS.map((prop) => (
          <div key={prop.title} className="rounded-card border border-border bg-surface p-6 shadow-card">
            <h2 className="text-lg font-semibold">{prop.title}</h2>
            <p className="mt-2 text-muted">{prop.body}</p>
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

      <section className="flex flex-col items-center gap-4 rounded-card border border-border bg-surface p-10 text-center shadow-card">
        <h2 className="text-2xl font-semibold sm:text-3xl">Stop typing inspections. Start speaking them.</h2>
        <p className="max-w-xl text-muted">
          Walk a unit, talk it through, and let Inspoke do the paperwork.
        </p>
        <Link href="/register" className={CTA_CLASS}>
          Get started
        </Link>
      </section>

      <footer className="border-t border-border pt-8 text-center text-sm text-muted">
        <p className="mx-auto max-w-xl">
          The name comes from an old English verb — <em>inspeak</em>, "to instill or infuse by
          speaking." You speak, and the work appears.
        </p>
      </footer>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    </main>
  )
}
