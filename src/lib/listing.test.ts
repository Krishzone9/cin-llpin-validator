import { expect, test } from 'vitest'
import { validateBatch } from './validateBatch'
import { validateCin } from './validateCin'
import { filterRows, toCsv } from './results'

const reported = 'L62013MH2023PTC411571'
const check = (cin: string) => validateCin(cin, 2026)

test.each(['PTC', 'FTC', 'ULT', 'GAT', 'OPC'])('reviews L with %s only when listed', (code) => {
  const cin = reported.replace('PTC', code)
  expect(check(cin)).toMatchObject({
    status: 'review',
    issues: [
      { code: 'LISTED_PRIVATE_COMPANY', severity: 'warning', message: expect.stringContaining(code) },
    ],
    decoded: { listingStatus: 'Listed', companyTypeCode: code, incorporationYear: 2023 },
  })
  expect(check('U' + cin.slice(1)).status).toBe('valid')
})

test.each([
  'U62013MH2023PLC411571',
  'L62013MH2023PLC411571',
  'L62013MH2023GOI411571',
  'L62013MH2023SGC411571',
  'U00123TG1931OPC000001',
  'U00123TZ1931PTC000112',
])('avoids inferring historical or ownership restrictions for %s', (cin) => {
  expect(check(cin).status).toBe('valid')
})

test('preserves other warnings and gives structural errors priority', () => {
  expect(check('L62013ZZ1849PTC411571').issues.map((i) => i.code)).toEqual([
    'UNKNOWN_STATE_CODE',
    'HISTORICAL_YEAR',
    'LISTED_PRIVATE_COMPANY',
  ])
  expect(check('L62013MH2023XYZ411571').issues.map((i) => i.code)).toEqual(['UNKNOWN_COMPANY_TYPE'])
  for (const value of ['L62013MH2027PTC411571', 'L62013MH2023PTC41157X']) {
    expect(check(value)).toMatchObject({ status: 'invalid', decoded: null })
  }
})

test('carries listing warnings through search, duplicates, totals and CSV', async () => {
  const { rows, summary } = await validateBatch([reported, reported.toLowerCase(), 'AAA-1234'])
  expect(summary).toMatchObject({ valid: 1, review: 2, duplicates: 1, invalid: 0 })
  expect(rows[1]?.duplicateOf).toBe(1)
  const flagged = filterRows(rows, 'listed', 'review', 'CIN')
  expect(flagged).toHaveLength(2)
  expect(toCsv(flagged)).toContain(
    '"Needs review","Not checked","Company","Listed","Maharashtra","2023","Private Limited"',
  )
  expect(toCsv(flagged)).toContain('PTC identifies a private company')
})
