import { describe, expect, test } from 'vitest'
import { normalize, splitLines } from './normalize'
import { validateBatch } from './validateBatch'
import { validateCin } from './validateCin'
import { validateLlpin } from './validateLlpin'
import { fields, filterRows, toCsv } from './results'

const cin = 'L24219HR1985PLC122802'
const check = (value: string) => validateCin(value, 2026)

describe('Company identifiers', () => {
  test('decodes all segments without losing zeros', () => {
    expect(check('U00123TN1931PTC000112')).toMatchObject({
      kind: 'CIN',
      status: 'valid',
      issues: [],
      decoded: {
        entityType: 'Company',
        listingStatus: 'Unlisted',
        stateName: 'Tamil Nadu',
        stateCode: 'TN',
        incorporationYear: 1931,
        industryCode: '00123',
        companyType: 'Private Limited',
        companyTypeCode: 'PTC',
        registrationNumber: '000112',
      },
    })
    expect(check(cin).decoded?.listingStatus).toBe('Listed')
  })
  test.each([
    ['CT', 'Chhattisgarh'],
    ['LH', 'Ladakh'],
    ['MH', 'Maharashtra'],
    ['PN', 'Maharashtra'],
    ['TN', 'Tamil Nadu'],
    ['TZ', 'Tamil Nadu'],
    ['TG', 'Telangana'],
    ['UR', 'Uttarakhand'],
    ['OR', 'Odisha'],
    ['PY', 'Puducherry'],
    ['DN', 'Dadra and Nagar Haveli'],
    ['DD', 'Daman and Diu'],
  ])('recognises %s', (code, name) => {
    expect(check(cin.replace('HR', code))).toMatchObject({
      status: 'valid',
      decoded: { stateName: name },
    })
  })
  test.each(['CG', 'LA', 'ZZ', 'UK', 'OD', 'TS'])('reviews unfamiliar code %s', (code) => {
    expect(check(cin.replace('HR', code))).toMatchObject({
      status: 'review',
      decoded: { stateCode: code, stateName: null },
      issues: [{ severity: 'warning', code: 'UNKNOWN_STATE_CODE' }],
    })
  })
  test.each(['SGC', 'GOI', 'NPL', 'GAT', 'GAP', 'ULT', 'ULL', 'PTC', 'PLC', 'FTC', 'FLC', 'OPC'])(
    'supports %s',
    (code) => {
      expect(check('U24219HR1985' + code + '122802').status).toBe('valid')
    },
  )
  test.each([
    [cin.slice(1), 'INVALID_CIN_LENGTH'],
    [cin + '1', 'INVALID_CIN_LENGTH'],
    ['X' + cin.slice(1), 'INVALID_LISTING_CODE'],
    [cin.replace('24219', '2 219'), 'INVALID_INDUSTRY_CODE'],
    [cin.replace('HR', 'H0'), 'INVALID_STATE_CODE'],
    [cin.replace('1985', '0000'), 'INVALID_YEAR'],
    [cin.replace('1985', '2027'), 'INVALID_YEAR'],
    [cin.replace('1985', '19A5'), 'INVALID_YEAR'],
    [cin.replace('PLC', 'P2C'), 'INVALID_COMPANY_TYPE'],
    [cin.slice(0, -1) + 'A', 'INVALID_REGISTRATION_NUMBER'],
  ])('rejects %s', (value, code) => {
    expect(check(value)).toMatchObject({
      status: 'invalid',
      decoded: null,
      issues: [{ code, severity: 'error' }],
    })
  })
  test('accepts the reference year', () =>
    expect(check(cin.replace('1985', '2026')).status).toBe('valid'))
  test('keeps unknown type codes visible', () => {
    expect(check(cin.replace('PLC', 'XYZ'))).toMatchObject({
      status: 'review',
      decoded: { companyType: null, companyTypeCode: 'XYZ' },
    })
  })
  test('errors take precedence over warnings', () => {
    const row = check('X24219ZZ2099XYZ12280Z')
    expect(row.status).toBe('invalid')
    expect(row.issues.map((i) => i.code)).toEqual([
      'INVALID_LISTING_CODE',
      'UNKNOWN_STATE_CODE',
      'INVALID_YEAR',
      'UNKNOWN_COMPANY_TYPE',
      'INVALID_REGISTRATION_NUMBER',
    ])
  })
})

describe('LLPIN', () => {
  test.each(['AAB-9711', 'AAA-0001', 'ZZZ-9999'])(
    'never invents state or year for %s',
    async (value) => {
      const result = validateLlpin(value)
      expect(result).toMatchObject({
        status: 'valid',
        kind: 'LLPIN',
        decoded: {
          listingStatus: 'Not applicable',
          stateName: null,
          incorporationYear: null,
          requiresRegistryLookup: true,
        },
      })
      const { rows } = await validateBatch([value])
      expect(fields(rows[0]!).slice(2, 4)).toEqual([
        'Registry lookup required',
        'Registry lookup required',
      ])
      expect(toCsv(rows)).toContain(
        '"Not applicable","Registry lookup required","Registry lookup required"',
      )
    },
  )
  test.each([
    ['AAB9711', 'MISSING_LLPIN_HYPHEN'],
    ['AB-1234', 'INVALID_PREFIX'],
    ['ABCD-1234', 'INVALID_PREFIX'],
    ['AA1-9711', 'INVALID_PREFIX'],
    ['ABC-123', 'INVALID_SUFFIX'],
    ['ABC-12345', 'INVALID_SUFFIX'],
    ['ABC-12A4', 'INVALID_SUFFIX'],
    ['ABC–1234', 'INVALID_SEPARATOR'],
    ['ABC 1234', 'INVALID_SEPARATOR'],
    ['ABC-１２３４', 'INVALID_SUFFIX'],
    ['ABC--1234', 'INVALID_SUFFIX'],
  ])('reports %s', async (value, code) => {
    const { rows } = await validateBatch([value])
    expect(rows[0]).toMatchObject({ status: 'invalid', decoded: null, kind: 'LLPIN' })
    expect(rows[0]?.issues.map((issue) => issue.code)).toContain(code)
  })
})

describe('Bulk input and export', () => {
  test('ignores only surrounding whitespace, preserving the original', () => {
    expect(normalize('  aß c\t', 4)).toEqual({
      lineNumber: 4,
      originalValue: '  aß c\t',
      normalizedValue: 'Aß C',
    })
  })
  test('empty batches contain no results', async () => {
    for (const input of ['', '  \r\n\t\n'])
      expect((await validateBatch(splitLines(input))).rows).toEqual([])
  })
  test('preserves order and line numbers across line endings and duplicate errors', async () => {
    const { rows, summary } = await validateBatch(
      splitLines(
        '\n  aab-9711 \r\n\rAAB-9711\nbad\nBAD\n' + cin.toLowerCase() + '\n' + cin.replace('HR', 'ZZ'),
      ),
    )
    expect(rows.map((r) => r.input.lineNumber)).toEqual([2, 4, 5, 6, 7, 8])
    expect(rows.map((r) => r.duplicateOf)).toEqual([null, 2, null, 5, null, null])
    expect(rows[0]?.input.originalValue).toBe('  aab-9711 ')
    expect(rows.every((r) => r.registrationStatus === 'not_checked')).toBe(true)
    expect(summary).toEqual({
      total: 6,
      valid: 3,
      invalid: 2,
      review: 1,
      companies: 2,
      llps: 2,
      duplicates: 2,
      blankLines: 2,
    })
  })
  test('malformed and very long entries do not interrupt processing', async () => {
    const { rows } = await validateBatch([
      'x'.repeat(100000),
      '123456',
      'hello',
      cin.slice(0, -1),
      cin + '1',
      cin,
    ])
    expect(rows.map((r) => r.status)).toEqual([
      'invalid',
      'invalid',
      'invalid',
      'invalid',
      'invalid',
      'valid',
    ])
    expect(rows[0]?.kind).toBe('UNKNOWN')
  })
  test('filters by format, duplicate, state and status', async () => {
    const { rows } = await validateBatch([cin, cin, 'ABC-1234', 'error'])
    expect(filterRows(rows, 'hAryAna', 'duplicates', 'CIN')).toHaveLength(1)
    expect(filterRows(rows, '', 'valid', 'LLPIN')).toHaveLength(1)
    expect(filterRows(rows, '', 'invalid', 'all')).toHaveLength(1)
    expect(filterRows(rows, 'nothing', 'all', 'all')).toHaveLength(0)
  })
  test('quotes CSV, neutralises formulas and preserves duplicates', async () => {
    const { rows } = await validateBatch([' =SUM(1,2)', '"bad",hi', 'aab-9711', 'AAB-9711'])
    const csv = toCsv(rows)
    expect(csv).toContain('"\' =SUM(1,2)"')
    expect(csv).toContain('"""bad"",hi"')
    expect(csv).toContain('"Not checked"')
    expect(csv).toContain('"3",""')
    expect(csv.split('\r\n')).toHaveLength(5)
  })
  test('validates 10,000 distinct LLPINs with progress updates', async () => {
    const lines = Array.from({ length: 10000 }, (_, i) => 'AAA-' + String(i).padStart(4, '0'))
    const progress: number[] = []
    const { rows, summary } = await validateBatch(lines, 2026, (n) => progress.push(n))
    expect(progress).toEqual([20, 40, 60, 80])
    expect(summary).toMatchObject({ total: 10000, valid: 10000, duplicates: 0, llps: 10000 })
    expect(rows[9999]?.input).toMatchObject({ lineNumber: 10000, normalizedValue: 'AAA-9999' })
    expect(
      rows.every((r) => r.decoded?.stateName === null && r.decoded.incorporationYear === null),
    ).toBe(true)
  })
  test('counts a mixed 10,000-row batch', async () => {
    const { summary } = await validateBatch(
      Array(2500)
        .fill([cin, 'bad', cin.replace('HR', 'ZZ'), 'ABC-1234'])
        .flat(),
    )
    expect(summary).toMatchObject({
      total: 10000,
      valid: 5000,
      review: 2500,
      invalid: 2500,
      duplicates: 9996,
    })
  })
})
