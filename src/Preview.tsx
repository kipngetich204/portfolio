import { Button, ButtonLink, Card, Container, SectionHeading, Tag } from '@/components/ui'

export default function Preview() {
  return (
    <main className="py-12">
      <Container>
        <SectionHeading title="Preview" description="Temporary page to check the UI primitives." />
        <div className="mb-6 flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button disabled>Disabled</Button>
          <ButtonLink href="https://github.com/kipngetich204" external variant="secondary">
            External link
          </ButtonLink>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <h3 className="mb-2 font-medium">Plain card</h3>
            <div className="flex gap-2"><Tag>React</Tag><Tag>TypeScript</Tag></div>
          </Card>
          <Card interactive>
            <h3 className="mb-2 font-medium">Interactive card</h3>
            <p className="text-sm text-muted">Hover to see the border change.</p>
          </Card>
        </div>
      </Container>
    </main>
  )
}