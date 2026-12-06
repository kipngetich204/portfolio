import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ElementType, ReactNode } from 'react'

/** Joins class names, skipping empty values. */
function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

/* ------------------------------------------------------------------
   Layout
   ------------------------------------------------------------------ */

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('mx-auto w-full max-w-5xl px-4 sm:px-6', className)}>{children}</div>
}

export function SectionHeading({
  title,
  description,
  id,
}: {
  title: string
  description?: string
  id?: string
}) {
  return (
    <div className="mb-8">
      <h2 id={id} className="text-2xl font-semibold text-fg sm:text-3xl">
        {title}
      </h2>
      {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------
   Card: solid surface, subtle border, no shadow, no gradient
   ------------------------------------------------------------------ */

export function Card({
  as: Component = 'div',
  children,
  className,
  interactive = false,
}: {
  as?: ElementType
  children: ReactNode
  className?: string
  /** Adds a border colour change on hover, for cards that are links. */
  interactive?: boolean
}) {
  return (
    <Component
      className={cx(
        'rounded-lg border border-line bg-surface p-5',
        interactive && 'transition-colors duration-150 hover:border-accent',
        className,
      )}
    >
      {children}
    </Component>
  )
}

/* ------------------------------------------------------------------
   Tag: small label for technologies, categories and status
   ------------------------------------------------------------------ */

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded border border-line px-2 py-0.5 font-mono text-xs text-muted">
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------
   Buttons
   ------------------------------------------------------------------ */

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

const base =
  'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-page hover:bg-accent-hover',
  secondary: 'border border-line text-fg hover:border-accent hover:text-accent',
  ghost: 'text-muted hover:text-fg',
}

/** Class string for styling other elements (such as a router Link) like a button. */
export function buttonClasses(variant: ButtonVariant = 'primary', className?: string): string {
  return cx(base, variants[variant], className)
}

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />
}

/** A real link that looks like a button. Opens in a new tab when external. */
export function ButtonLink({
  variant = 'primary',
  className,
  external = false,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant; external?: boolean }) {
  return (
    <a
      className={buttonClasses(variant, className)}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...props}
    />
  )
}