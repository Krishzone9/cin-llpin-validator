import { useMemo, useRef, useState } from 'react'
import { ArrowRight, FileCheck2, FileText, Info, LockKeyhole, Trash2 } from 'lucide-react'
import { canLoadSample } from './lib/sample'
import Guide from './components/Guide'
import Results from './components/Results'
import { splitLines } from './lib/normalize'
import { validateBatch } from './lib/validateBatch'
import type { Batch } from './types/validation'

const sample = [
  'L24219HR1985PLC122802',
  'AAB-9711',
  'U40108CT2003SGC015822',
  'ABC-123',
  'U74999LH2021GOI011282',
  'U40108ZZ2003SGC015822',
  'aab-9711',
].join('\n')

export default function App() {
  const [input, setInput] = useState('')
  const [batch, setBatch] = useState<Batch | null>(null)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const [revision, setRevision] = useState(0)
  const editor = useRef<HTMLTextAreaElement>(null)
  const numbers = useRef<HTMLDivElement>(null)
  const resultTitle = useRef<HTMLDivElement>(null)
  const lines = useMemo(() => splitLines(input), [input])
  const count = useMemo(() => lines.reduce((n, line) => n + Number(!!line.trim()), 0), [lines])
  const gutter = useMemo(
    () => Array.from({ length: Math.max(6, lines.length) }, (_, i) => i + 1).join('\n'),
    [lines.length],
  )
  const busy = progress !== null

  function update(text: string, reset = false) {
    setInput(text)
    setError('')
    setBatch(null)
    if (reset && editor.current) {
      editor.current.focus()
      editor.current.scrollTop = 0
      editor.current.scrollLeft = 0
      if (numbers.current) numbers.current.scrollTop = 0
    }
  }

  // Avoid a long native editing transaction when a spreadsheet is pasted.
  function pasteBatch(event: React.ClipboardEvent<HTMLTextAreaElement>) {
    const text = event.clipboardData.getData('text/plain')
    if (busy || text.length < 16000) return
    event.preventDefault()
    const element = event.currentTarget
    const pasted = text.replace(/\r\n?/g, '\n')
    const start = element.selectionStart
    const end = element.selectionEnd
    const next = input.slice(0, start) + pasted + input.slice(end)
    update(next)
    requestAnimationFrame(() => {
      const caret = start + pasted.length
      element.setSelectionRange(caret, caret)
      if (start === 0) element.scrollTop = 0
    })
  }

  async function run() {
    if (busy) return
    if (!count) {
      setError('Enter at least one CIN or LLPIN, or load the sample list.')
      editor.current?.focus()
      return
    }
    setProgress(0)
    setError('')
    try {
      const next = await validateBatch(lines, undefined, setProgress)
      setBatch(next)
      setRevision((v) => v + 1)
      requestAnimationFrame(() => {
        resultTitle.current?.focus({ preventScroll: true })
        resultTitle.current?.scrollIntoView({ block: 'start' })
      })
    } catch {
      setError('The list could not be processed. Your input is intact. Try a smaller batch.')
    } finally {
      setProgress(null)
    }
  }

  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <div className="brand flex items-center gap-2">
            <span>
              <FileCheck2 size={22} />
            </span>
            FileSure
          </div>
          <span className="privacy flex items-center gap-2">
            <LockKeyhole size={15} />
            Processed on this device
          </span>
        </div>
      </header>
      <main className="wrap">
        <h1>CIN &amp; LLPIN validator</h1>
        <p className="subtitle">
          Check Indian company and LLP identifiers in bulk and decode the details they contain.
        </p>
        <div className="workspace">
          <section className="panel inputPanel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>
                <label htmlFor="identifiers">Identifiers</label>
              </h2>
              <button
                className="textBtn"
                disabled={busy}
                onClick={() => {
                  if (canLoadSample(input, (message) => window.confirm(message))) update(sample, true)
                }}
              >
                <FileText size={16} />
                Load sample
              </button>
            </div>
            <p id="hint">Paste one CIN or LLPIN per line. Blank lines are skipped.</p>
            <div className={'editor ' + (lines.length > 999 ? 'wide ' : '') + (error ? 'problem' : '')}>
              <div aria-hidden="true" ref={numbers}>
                {gutter}
              </div>
              <textarea
                id="identifiers"
                ref={editor}
                aria-describedby={error ? 'hint error' : 'hint'}
                aria-invalid={!!error}
                readOnly={busy}
                onPaste={pasteBatch}
                value={input}
                spellCheck={false}
                autoComplete="off"
                wrap="off"
                placeholder={'L24219HR1985PLC122802\nAAB-9711'}
                onChange={(e) => update(e.target.value)}
                onScroll={(e) => {
                  if (numbers.current) numbers.current.scrollTop = e.currentTarget.scrollTop
                }}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault()
                    void run()
                  }
                }}
              />
            </div>
            {error && (
              <p className="error" id="error" role="alert">
                {error}
              </p>
            )}
            <div className="actions flex flex-wrap items-center gap-4">
              <span>
                {count.toLocaleString('en-IN')} {count === 1 ? 'entry' : 'entries'}
              </span>
              <button className="clear" disabled={busy || !input} onClick={() => update('', true)}>
                <Trash2 size={15} />
                Clear
              </button>
              <button className="primary" disabled={busy} onClick={run}>
                {busy ? 'Checking ' + progress + '%' : 'Validate identifiers'}
                <ArrowRight size={18} />
              </button>
            </div>
          </section>
          <Guide />
        </div>
        <p className="notice flex items-start gap-2">
          <Info size={16} />
          Format checks do not confirm registration, legal existence or current status with the Ministry
          of Corporate Affairs (MCA).
        </p>
        <div ref={resultTitle} tabIndex={-1} className="resultsAnchor">
          <div role="status" className="sr-only">
            {busy
              ? 'Checking ' + progress + '%'
              : batch &&
                batch.summary.total +
                  ' entries checked. ' +
                  batch.summary.invalid +
                  ' invalid, ' +
                  batch.summary.review +
                  ' need review.'}
          </div>
          <Results key={revision} batch={batch} />
        </div>
      </main>
    </>
  )
}
