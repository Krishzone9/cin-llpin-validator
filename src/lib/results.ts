import type { Result, Status } from '../types/validation'

export const labels = { valid: 'Format matches', invalid: 'Invalid format', review: 'Needs review' }
export const registrationLabels: Record<Result['registrationStatus'], string> = {
  not_checked: 'Not checked',
}
export type Filter = Status | 'all' | 'duplicates'
export const pageSize = 50
export function filterRows(rows: Result[], query: string, filter: Filter, kind: string) {
  const needle = query.trim().toLowerCase()
  return rows.filter((row) => {
    if (filter === 'duplicates' ? !row.duplicateOf : filter !== 'all' && row.status !== filter)
      return false
    if (kind !== 'all' && row.kind !== kind) return false
    const d = row.decoded
    if (needle === 'listed' || needle === 'unlisted') return d?.listingStatus.toLowerCase() === needle
    return (
      !needle ||
      [row.input.normalizedValue, d?.stateName, d?.companyType, d?.entityType, d?.listingStatus].some(
        (value) => value?.toLowerCase().includes(needle),
      )
    )
  })
}

export function fields(row: Result) {
  const d = row.decoded
  const lookup = 'Registry lookup required'
  return [
    d?.entityType ?? (row.kind === 'UNKNOWN' ? '—' : row.kind + ' candidate'),
    d?.listingStatus ?? '—',
    !d ? '—' : d.entityType === 'LLP' ? lookup : (d.stateName ?? 'Unknown (' + d.stateCode + ')'),
    !d ? '—' : d.entityType === 'LLP' ? lookup : (d.incorporationYear?.toString() ?? 'Check year'),
    !d
      ? '—'
      : (d.companyType ?? (d.entityType === 'Company' ? 'Unknown (' + d.companyTypeCode + ')' : '—')),
  ]
}

function quote(value: string) {
  // Spreadsheet programs may execute formulas even when a cell is quoted.
  const safe = /^[\s\p{Cc}]*[=+@-]|^[\t\r\n]/u.test(value) ? "'" + value : value
  return '"' + safe.replaceAll('"', '""') + '"'
}
export function toCsv(rows: Result[]) {
  const header = [
    'Line',
    'Original input',
    'Normalized identifier',
    'Format status',
    'Registration',
    'Entity',
    'Listing (encoded)',
    'State',
    'Year (encoded)',
    'Type',
    'Duplicate of line',
    'Details',
  ]
  return (
    '\uFEFF' +
    [
      header.map(quote).join(','),
      ...rows.map((row) =>
        [
          String(row.input.lineNumber),
          row.input.originalValue,
          row.input.normalizedValue,
          labels[row.status],
          registrationLabels[row.registrationStatus],
          ...fields(row),
          String(row.duplicateOf ?? ''),
          row.issues.map((issue) => issue.message).join(' '),
        ]
          .map(quote)
          .join(','),
      ),
    ].join('\r\n')
  )
}

export function downloadCsv(rows: Result[]) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
  link.download = 'filesure-format-results.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
