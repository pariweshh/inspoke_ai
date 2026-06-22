import type { InputHTMLAttributes } from 'react'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

/**
 * Labelled text input matching the field-ui standard: a real <label> wrapping
 * the control (≥44px tap target, ≥16px text, token-based border/surface). A
 * required field shows a visible marker plus screen-reader text.
 */
export function TextField({ label, required, className = '', ...props }: TextFieldProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span>
        {label}
        {required ? (
          <>
            <span aria-hidden="true" className="text-cancel"> *</span>
            <span className="sr-only"> (required)</span>
          </>
        ) : null}
      </span>
      <input
        required={required}
        className={`min-h-[44px] w-full rounded-control border border-border bg-surface px-3 text-base focus-visible:outline-none ${className}`}
        {...props}
      />
    </label>
  )
}
