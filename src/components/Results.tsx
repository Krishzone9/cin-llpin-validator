import { useDeferredValue, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ScanText,
  ChevronLeft,
  ChevronRight,
  CircleX,
  Download,
  Search,
  Table2,
} from 'lucide-react'
import { mca } from '../data/mca'
import type { Batch, Result } from '../types/validation'
import {
  downloadCsv,
  fields,
  filterRows,
  labels,
  registrationLabels,
  pageSize,
  type Filter,
} from '../lib/results'

const icons = { valid: ScanText, invalid: CircleX, review: AlertTriangle }
const headings = ['Entity', 'Listing', 'State', 'Year', 'Type']
function Row({ row }: { row: Result }) {
  const Icon = icons[row.status]
  const { originalValue, normalizedValue, lineNumber } = row.input
  return (
    <tr>
      <td className="line">
        <span className="md:hidden">Line </span>
        {lineNumber}
      </td>
      <td className="identifier">
        <code>{originalValue}</code>
        {normalizedValue !== originalValue && <small>Checked as {normalizedValue}</small>}
        {row.duplicateOf && <small>Duplicate of line {row.duplicateOf}</small>}
        {row.issues.map((issue) => (
          <small key={issue.code} className={issue.severity}>
            {issue.message}
          </small>
        ))}
      </td>
      <td className="status">
        <span className={'badge ' + row.status}>
          <Icon size={14} />
          {labels[row.status]}
        </span>
        <small className="registry">
          Registration {registrationLabels[row.registrationStatus].toLowerCase()}
        </small>
      </td>
      {fields(row).map((value, i) => (
        <td data-label={headings[i]} key={i} className={value.startsWith('Registry') ? 'muted' : ''}>
          {value}
        </td>
      ))}
    </tr>
  )
}

export default function Results({ batch }: { batch: Batch | null }) {
  const [query, search] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [kind, setKind] = useState('all')
  const [page, setPage] = useState(0)
  const deferred = useDeferredValue(query)
  const rows = useMemo(
    () => (batch ? filterRows(batch.rows, deferred, filter, kind) : []),
    [batch, deferred, filter, kind],
  )
  const start = page * pageSize
  const summary = batch?.summary
  return (
    <section className="panel results" aria-label="Validation results">
      <div className="resultsHead flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2">
          <Table2 size={19} />
          Results{summary && <span className="count">{summary.total.toLocaleString('en-IN')}</span>}
        </h2>
        <button
          className="outlineBtn"
          disabled={!rows.length || deferred !== query}
          onClick={() => downloadCsv(rows)}
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>
      {!summary ? (
        <div className="empty">
          <div className="emptyIcon">
            <Search size={23} />
          </div>
          <h3>No results yet</h3>
          <p>Validate a list to see each identifier and its decoded details.</p>
        </div>
      ) : (
        <>
          <div className="stats">
            {(['all', 'valid', 'review', 'invalid', 'duplicates'] as const).map((f) => (
              <button
                key={f}
                className={f}
                aria-pressed={filter === f}
                onClick={() => {
                  setFilter(f)
                  setPage(0)
                }}
              >
                {f === 'all' ? 'Total' : f === 'duplicates' ? 'Duplicates' : labels[f]}
                <strong>{summary[f === 'all' ? 'total' : f].toLocaleString('en-IN')}</strong>
              </button>
            ))}
          </div>
          <div className="tools flex flex-wrap items-center gap-3">
            <label className="search">
              <Search size={16} />
              <input
                type="search"
                aria-label="Search results"
                placeholder="Search identifier, state or type"
                value={query}
                onChange={(e) => {
                  search(e.target.value)
                  setPage(0)
                }}
              />
            </label>
            <select
              aria-label="Identifier format"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value)
                setPage(0)
              }}
            >
              <option value="all">All formats</option>
              <option>CIN</option>
              <option>LLPIN</option>
              <option value="UNKNOWN">Unknown</option>
            </select>
            <button
              className="textBtn"
              onClick={() => {
                setPage(0)
                search('')
                setKind('all')
                setFilter('all')
              }}
            >
              Reset filters
            </button>
          </div>
          <p className="note">
            <strong>Format checks only.</strong> Changing digits can still produce a matching format. To
            confirm registration, search the exact identifier in{' '}
            <a href={mca.master} target="_blank" rel="noreferrer">
              MCA Master Data Services
            </a>
            . If redirected, choose MCA Services → Master Data. LLP state and year require a lookup. CSV
            includes all matching rows.
          </p>
          {rows.length ? (
            <table>
              <thead>
                <tr>
                  {['Line', 'Identifier', 'Format status', ...headings].map((h) => (
                    <th scope="col" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(start, start + pageSize).map((row) => (
                  <Row key={row.input.lineNumber} row={row} />
                ))}
              </tbody>
            </table>
          ) : (
            <p className="empty">No matching entries. Try resetting the filters.</p>
          )}
          <div className="pager flex items-center justify-between">
            <span role="status">
              {rows.length
                ? start + 1 + '–' + Math.min(start + pageSize, rows.length) + ' of ' + rows.length
                : '0 matches'}
            </span>
            <div className="flex gap-2">
              <button
                className="outlineBtn"
                aria-label="Previous page"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="outlineBtn"
                aria-label="Next page"
                disabled={start + pageSize >= rows.length}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
