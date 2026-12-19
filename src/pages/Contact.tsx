import { useEffect, useState, type FormEvent } from 'react'
import { Button, Container, SectionHeading } from '@/components/ui'
import { LIMITS, sendContactMessage, validateContact, type ContactErrors } from '@/features/contact/contactService'
import { trackContactSubmit } from '@/features/tracking/trackingService'

type Status = 'idle' | 'sending' | 'success' | 'error'

const fieldClass =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-fg placeholder:text-muted aria-[invalid=true]:border-danger'

export default function Contact() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [trap, setTrap] = useState('') // honeypot: real visitors never see or fill this
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<Status>('idle')

  useEffect(() => {
    document.title = 'Contact | Engineering Portfolio'
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return

    const { values, errors: found } = validateContact({ name, email, message })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    // A bot filled the hidden field. Pretend it worked and store nothing.
    if (trap) {
      setStatus('success')
      return
    }

    setStatus('sending')
    try {
      await sendContactMessage(values)
      trackContactSubmit(true)
      setName('')
      setEmail('')
      setMessage('')
      setStatus('success')
    } catch {
      trackContactSubmit(false)
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <Container className="py-16">
        <SectionHeading title="Message sent" />
        <div role="status" className="max-w-xl">
          <p className="text-muted">Thank you. Your message has been delivered and I will reply by email.</p>
          <Button variant="secondary" className="mt-6" onClick={() => setStatus('idle')}>
            Send another message
          </Button>
        </div>
      </Container>
    )
  }

  return (
    <Container className="py-16">
      <h1 className="sr-only">Contact</h1>
      <SectionHeading
        title="Contact"
        description="Questions, opportunities or collaboration: send a message and I will reply by email."
      />

      <form onSubmit={handleSubmit} noValidate className="max-w-xl space-y-5">
        <div>
          <label htmlFor="contact-name" className="mb-1 block text-sm text-fg">
            Name
          </label>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            maxLength={LIMITS.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'contact-name-error' : undefined}
            className={fieldClass}
          />
          {errors.name && (
            <p id="contact-name-error" className="mt-1 text-sm text-danger">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-email" className="mb-1 block text-sm text-fg">
            Email
          </label>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            maxLength={LIMITS.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'contact-email-error' : undefined}
            className={fieldClass}
          />
          {errors.email && (
            <p id="contact-email-error" className="mt-1 text-sm text-danger">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-message" className="mb-1 block text-sm text-fg">
            Message
          </label>
          <textarea
            id="contact-message"
            rows={6}
            maxLength={LIMITS.message}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : 'contact-message-count'}
            className={fieldClass}
          />
          <div className="mt-1 flex justify-between gap-4 text-sm">
            {errors.message ? (
              <p id="contact-message-error" className="text-danger">
                {errors.message}
              </p>
            ) : (
              <span />
            )}
            <span id="contact-message-count" className="text-muted">
              {message.length}/{LIMITS.message}
            </span>
          </div>
        </div>

        {/* Honeypot field: hidden from people and from assistive technology */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="contact-website">Leave this field empty</label>
          <input
            id="contact-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
          />
        </div>

        {status === 'error' && (
          <p role="alert" className="text-sm text-danger">
            Your message could not be sent. Please check your connection and try again.
          </p>
        )}

        <div className="flex items-center gap-4">
          <Button type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending...' : 'Send message'}
          </Button>
          <p className="text-sm text-muted">
            Your name, email and message are stored so I can reply. See the{' '}
            <a href="/privacy" className="underline hover:text-fg">
              privacy notice
            </a>
            .
          </p>
        </div>
      </form>
    </Container>
  )
}