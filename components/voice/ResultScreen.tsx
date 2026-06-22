import { Button } from '@/components/ui/Button'

interface ResultScreenProps {
  message: string
  onNext: () => void
}

function CheckGlyph() {
  return (
    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-confirm/10 text-confirm">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

export function ResultScreen({ message, onNext }: ResultScreenProps) {
  return (
    <section className="flex flex-col items-center gap-6 py-8 text-center" aria-live="polite">
      <CheckGlyph />
      <h2 className="text-2xl font-semibold">{message}</h2>
      <div className="w-full max-w-sm">
        <Button variant="primary" fullWidth onClick={onNext}>
          Start next unit
        </Button>
      </div>
    </section>
  )
}
