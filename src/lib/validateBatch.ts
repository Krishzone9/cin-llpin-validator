import type { Batch, Outcome, Result } from '../types/validation'
import { normalize } from './normalize'
import { validateCin } from './validateCin'
import { validateLlpin } from './validateLlpin'

function classify(value: string, year: number): Outcome {
  // A clear LLP prefix takes precedence even when the suffix makes it CIN-length.
  if (/^[A-Z]{3}-/.test(value)) return validateLlpin(value)
  if (
    value.length === 21 ||
    (/^[LU]\d/.test(value) && value.length >= 10) ||
    /^.\d{5}[A-Z]{2}\d{4}/.test(value)
  )
    return validateCin(value, year)
  if (
    value.length <= 15 &&
    (/^.{1,5}-/.test(value) || /^[A-Z]{3}.\d/.test(value) || /^.{3}.\d{4}$/.test(value))
  )
    return validateLlpin(value)
  return {
    kind: 'UNKNOWN',
    status: 'invalid',
    decoded: null,
    issues: [
      {
        code: 'UNKNOWN_IDENTIFIER',
        severity: 'error',
        message: 'Enter one 21-character CIN or an LLPIN like ABC-1234 per line.',
      },
    ],
  }
}

export async function validateBatch(
  lines: string[],
  year = new Date().getFullYear(),
  progress?: (percent: number) => void,
): Promise<Batch> {
  const seen = new Map<string, number>()
  const rows: Result[] = []
  const summary = {
    total: 0,
    valid: 0,
    invalid: 0,
    review: 0,
    companies: 0,
    llps: 0,
    duplicates: 0,
    blankLines: 0,
  }
  for (const [index, line] of lines.entries()) {
    if (progress && index && index % 2000 === 0) {
      progress(Math.floor((index * 100) / lines.length))
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    const input = normalize(line, index + 1)
    const key = input.normalizedValue
    if (!key) {
      summary.blankLines++
      continue
    }
    const duplicateOf = seen.get(key) ?? null
    if (duplicateOf) summary.duplicates++
    else seen.set(key, input.lineNumber)
    const result = classify(key, year)
    rows.push({ ...result, input, duplicateOf, registrationStatus: 'not_checked' })
    summary.total++
    summary[result.status]++
    if (result.decoded?.entityType === 'Company') summary.companies++
    if (result.decoded?.entityType === 'LLP') summary.llps++
  }
  return { rows, summary }
}
