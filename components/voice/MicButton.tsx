export type MicState = 'idle' | 'listening' | 'processing'

interface MicButtonProps {
  state: MicState
  onClick: () => void
  disabled?: boolean
}

const LABELS: Record<MicState, string> = {
  idle: 'Tap to start',
  listening: 'Listening…',
  processing: 'Processing…',
}

const BACKGROUNDS: Record<MicState, string> = {
  idle: 'bg-primary',
  listening: 'bg-cancel ring-4 ring-cancel/25 animate-pulse',
  processing: 'bg-muted',
}

function MicGlyph() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 15a3 3 0 0 0 3-3V7a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Z" fill="currentColor" />
      <path d="M19 11a7 7 0 0 1-14 0M12 18v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Mic control with a clearly distinct idle / listening / processing state
 * (color + motion + a text label, never a spinner alone). The label is an
 * aria-live region so screen readers announce voice-state changes.
 */
export function MicButton({ state, onClick, disabled = false }: MicButtonProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={state === 'listening' ? 'Stop recording' : 'Start recording'}
        className={`flex h-24 w-24 items-center justify-center rounded-full text-on-primary transition-colors disabled:opacity-50 ${BACKGROUNDS[state]}`}
      >
        <MicGlyph />
      </button>
      <span className="text-sm font-medium text-muted" role="status" aria-live="polite">
        {LABELS[state]}
      </span>
    </div>
  )
}
