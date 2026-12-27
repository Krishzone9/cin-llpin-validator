import type { Issue, Outcome } from '../types/validation'

export function validateLlpin(value: string): Outcome {
  const issues: Issue[] = []
  const add = (code: Issue['code'], message: string) => issues.push({ code, message, severity: 'error' })
  const separator = value.indexOf('-')
  if (/^[A-Z]{3}\d{4}$/.test(value)) {
    add(
      'MISSING_LLPIN_HYPHEN',
      'Insert a hyphen after the third letter. Try ' + value.slice(0, 3) + '-' + value.slice(3) + '.',
    )
  } else {
    if (value.length !== 8)
      add('INVALID_LLPIN_LENGTH', 'An LLPIN needs eight characters in the form ABC-1234.')
    if (!/^[A-Z]{3}$/.test(value.slice(0, separator < 0 ? 3 : separator)))
      add('INVALID_PREFIX', 'Use exactly three letters before the hyphen.')
    if (value[3] !== '-') add('INVALID_SEPARATOR', 'Use a standard hyphen (-) at position 4.')
    if (!/^\d{4}$/.test(value.slice(separator < 0 ? 4 : separator + 1)))
      add('INVALID_SUFFIX', 'Use exactly four digits after the hyphen.')
  }
  if (issues.length) return { kind: 'LLPIN', status: 'invalid', issues, decoded: null }
  return {
    kind: 'LLPIN',
    status: 'valid',
    issues,
    decoded: {
      entityType: 'LLP',
      listingStatus: 'Not applicable',
      stateName: null,
      incorporationYear: null,
      companyType: 'Limited Liability Partnership',
      requiresRegistryLookup: true,
    },
  }
}
