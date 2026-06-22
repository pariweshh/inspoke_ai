import type { SelectHTMLAttributes, ReactNode } from 'react'

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  children: ReactNode
}

/**
 * Labelled native <select> matching the field-ui standard: a real <label>
 * wrapping the control (≥44px tap target, ≥16px text, token-based border/
 * surface). Native select is deliberate — it's the most reliable, accessible
 * picker on a phone in the field. Pass <option> elements as children.
 */
export function SelectField({ label, required, className = '', children, ...props }: SelectFieldProps) {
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
      <select
        required={required}
        className={`min-h-[44px] w-full rounded-control border border-border bg-surface px-3 text-base focus-visible:outline-none ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  )
}
