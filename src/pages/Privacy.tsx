import { useEffect } from 'react'
import { Container, SectionHeading } from '@/components/ui'

const LAST_UPDATED = '19 December 2026'

export default function Privacy() {
  useEffect(() => {
    document.title = 'Privacy | Engineering Portfolio'
  }, [])

  return (
    <Container className="py-16">
      <h1 className="sr-only">Privacy notice</h1>
      <SectionHeading title="Privacy notice" description={`Last updated ${LAST_UPDATED}`} />

      <div className="max-w-2xl space-y-10 leading-relaxed text-muted">
        <section aria-labelledby="who-heading">
          <h2 id="who-heading" className="mb-3 text-xl font-semibold text-fg">
            Who is responsible
          </h2> 
          <p>
            This website is run by Kipngetich Brian as a personal portfolio. To ask a question about this notice or
            about your data, use the contact page.
          </p>
        </section>

        <section aria-labelledby="records-heading">
          <h2 id="records-heading" className="mb-3 text-xl font-semibold text-fg">
            What the site records
          </h2>
          <p className="mb-3">
            To understand how the portfolio is used, the site records a small set of interactions. Each record has a
            time, the page it happened on, and a random identifier that is created when you open the site and is
            discarded when you close the tab.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Pages you view, and the website you came from, if your browser shares it.</li>
            <li>Which project pages you open.</li>
            <li>When you download the CV.</li>
            <li>When you click a link to GitHub, LinkedIn, email, or a project&rsquo;s code or demo.</li>
            <li>Whether a contact form submission succeeded (not what it said).</li>
          </ul>
          <p className="mt-3">
  If your browser sends a &ldquo;Do Not Track&rdquo; signal, nothing is recorded.
</p>
        </section>

        <section aria-labelledby="not-heading">
          <h2 id="not-heading" className="mb-3 text-xl font-semibold text-fg">
            What the site does not record
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Your name, email address, or account details (visitors have no accounts).</li>
            <li>Your IP address or precise location, in the site&rsquo;s own records.</li>
            <li>Your browser or device details.</li>
            <li>Advertising or cross-site tracking data. No third-party analytics or advertising tools are used.</li>
            <li>No cookies are set by the site. The random identifier is kept in your browser&rsquo;s session storage only.</li>
          </ul>
        </section>

        <section aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="mb-3 text-xl font-semibold text-fg">
            If you send a message
          </h2>
          <p>
            The contact form stores the name, email address and message you type, so the owner can read and reply to
            it. Only the owner can read messages. They are kept until the owner deletes them, and you can ask for
            yours to be deleted at any time.
          </p>
        </section>

        <section aria-labelledby="retention-heading">
          <h2 id="retention-heading" className="mb-3 text-xl font-semibold text-fg">
            How long interaction records are kept
          </h2>
          <p>
            Interaction records are deleted automatically after 90 days. Only the owner can view them. They are
            used to see which parts of the portfolio are useful, and for nothing else.
          </p>
        </section>

        <section aria-labelledby="providers-heading">
          <h2 id="providers-heading" className="mb-3 text-xl font-semibold text-fg">
            Hosting and service providers
          </h2>
          <p>
            The site and its database run on Google Firebase. Like any web host, the provider processes technical
            data such as IP addresses to deliver pages and protect its service. That processing is covered by the
            provider&rsquo;s own terms and privacy policy, and the site does not store that data itself.
          </p>
        </section>

        <section aria-labelledby="rights-heading">
          <h2 id="rights-heading" className="mb-3 text-xl font-semibold text-fg">
            Your rights
          </h2>
          <p>
            Under Kenya&rsquo;s Data Protection Act, 2019, you may ask what personal data is held about you, ask for
            it to be corrected or deleted, and complain to the Office of the Data Protection Commissioner. Because
            interaction records carry no name or contact details, they usually cannot be linked back to a person.
          </p>
        </section>

        <section aria-labelledby="changes-heading">
          <h2 id="changes-heading" className="mb-3 text-xl font-semibold text-fg">
            Changes to this notice
          </h2>
          <p>If the site starts recording anything new, this page will be updated first, and the date above will change.</p>
        </section>
      </div>
    </Container>
  )
}