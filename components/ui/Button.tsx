import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'confirm' | 'cancel'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  fullWidth?: boolean
}

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-control px-5 min-h-[44px] text-base font-semibold transition-colors focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-active',
  secondary: 'bg-surface text-text border border-border hover:bg-bg',
  confirm: 'bg-confirm text-on-confirm hover:bg-confirm-hover',
  cancel: 'bg-surface text-cancel border border-cancel hover:bg-cancel hover:text-on-primary',
}

export function Button({ variant = 'primary', fullWidth = false, className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`${BASE} ${VARIANTS[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    />
  )
}
