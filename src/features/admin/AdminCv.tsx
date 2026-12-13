import { useState, type FormEvent } from 'react'
import { Button, Card, Container } from '@/components/ui'
import { useAuth } from '@/features/admin/AuthContext'
import {
  checkCvFile,
  getCurrentCv,
  recordCvReplacement,
  validateCvFileName,
  validateNote,
} from '@/features/admin/cvAdminService'
import { useAsync } from '@/lib/useAsync'

const fieldClass =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-fg aria-[invalid=true]:border-danger'

export default function AdminCv() {
  const auth = useAuth()
  const [version, setVersion] = useState(0)
  const state = useAsync(getCurrentCv, [version])

  const [fileName, setFileName] = useState('')
  const [note, setNote] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)
  const [noteError, setNoteError] = useState<string | null>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  if (auth.status !== 'owner') return null
  const uid = auth.user.uid

  async function handleCheck() {
    const name = fileName.trim()
    const problem = validateCvFileName(name)
    setFileError(problem)
    if (problem) return
    setBusy(true)
    const result = await checkCvFile(name)
    setBusy(false)
    setMessage(
      result === 'ok'
        ? { kind: 'ok', text: `/cv/${name} is being served as a PDF.` }
        : result === 'not-pdf'
          ? { kind: 'error', text: `/cv/${name} was not found as a PDF. Is it in public/cv/ and deployed?` }
          : { kind: 'error', text: 'Could not check the file. Please check your connection.' },
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const name = fileName.trim()
    const trimmedNote = note.trim()
    const fProblem = validateCvFileName(name)
    const nProblem = validateNote(trimmedNote)
    setFileError(fProblem)
    setNoteError(nProblem)
    if (fProblem || nProblem) return

    setBusy(true)
    setMessage(null)
    try {
      await recordCvReplacement(uid, name, trimmedNote)
      setMessage({ kind: 'ok', text: 'CV replacement recorded.' })
      setNote('')
      setVersion((v) => v + 1)
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : 'The change could not be saved.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container className="py-8">
      <h1 className="mb-8 text-2xl font-semibold">CV</h1>

      <section aria-labelledby="current-cv-heading" className="mb-10 max-w-2xl">
        <h2 id="current-cv-heading" className="mb-3 text-lg font-semibold">
          Current CV
        </h2>
        {state.status === 'loading' && <p role="status" className="text-muted">Loading...</p>}
        {state.status === 'error' && <p className="text-muted">Could not load the current record. Please refresh.</p>}
        {state.status === 'success' && !state.data && (
          <p className="text-muted">Nothing recorded yet. The site is using its default file name.</p>
        )}
        {state.status === 'success' && state.data && (
          <Card>
            <p className="font-medium text-fg">{state.data.fileName}</p>
            <a
              href={state.data.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm text-accent hover:text-accent-hover"
            >
              Open the file
            </a>
          </Card>
        )}
      </section>

      <section aria-labelledby="replace-heading" className="max-w-2xl">
        <h2 id="replace-heading" className="mb-3 text-lg font-semibold">
          Replace the CV
        </h2>
        <ol className="mb-6 list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>
            Put the new PDF in the project&rsquo;s <code className="font-mono">public/cv/</code> folder.
          </li>
          <li>Commit and deploy, so the file is live.</li>
          <li>Enter its file name below and record the replacement.</li>
        </ol>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="cv-file" className="mb-1 block text-sm text-fg">
              File name
            </label>
            <input
              id="cv-file"
              type="text"
              value={fileName}
              onChange={(e) => {
                setFileName(e.target.value)
                setMessage(null)
              }}
              aria-invalid={Boolean(fileError)}
              aria-describedby={fileError ? 'cv-file-error' : 'cv-file-hint'}
              className={fieldClass}
              placeholder="Kipngetich-Brian-CV.pdf"
            />
            {fileError ? (
              <p id="cv-file-error" className="mt-1 text-sm text-danger">
                {fileError}
              </p>
            ) : (
              <p id="cv-file-hint" className="mt-1 text-sm text-muted">
                Only the name, not the folder. The same name is fine when you replace the contents.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="cv-note" className="mb-1 block text-sm text-fg">
              Note (optional)
            </label>
            <input
              id="cv-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={Boolean(noteError)}
              aria-describedby={noteError ? 'cv-note-error' : undefined}
              className={fieldClass}
              placeholder="e.g. Added the new internship"
            />
            {noteError && (
              <p id="cv-note-error" className="mt-1 text-sm text-danger">
                {noteError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={busy}>
              {busy ? 'Working...' : 'Record replacement'}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={handleCheck}>
              Check file
            </Button>
          </div>

          {message && (
            <p
              role={message.kind === 'error' ? 'alert' : 'status'}
              className={`text-sm ${message.kind === 'error' ? 'text-danger' : 'text-muted'}`}
            >
              {message.text}
            </p>
          )}
        </form>
      </section>
    </Container>
  )
}