import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import Results from '../components/Results'
import { fields, toCsv } from './results'
import { validateBatch } from './validateBatch'

const original = 'L17110MH1973PLC019786'
const withYear = (year: string) => original.replace('1973', year)

test('digit changes cannot imply issuance in the model, results or export', async () => {
  const batch = await validateBatch([
    original,
    original.slice(0, -1) + '7',
    original.replace('17110', '17111'),
  ])
  expect(batch.summary.valid).toBe(3)
  expect(batch.rows.every((r) => r.registrationStatus === 'not_checked')).toBe(true)
  const html = renderToStaticMarkup(<Results batch={batch} />)
  expect(html.match(/Registration not checked/g)).toHaveLength(3)
  expect(html).toContain('Format checks only')
  expect(toCsv(batch.rows).match(/"Format matches","Not checked"/g)).toHaveLength(3)
})

test.each(['0001', '1500', '1849'])('flags %s without reporting a confirmed year', async (year) => {
  const batch = await validateBatch([withYear(year)])
  const row = batch.rows[0]!
  expect(row).toMatchObject({
    status: 'review',
    decoded: { incorporationYear: null, stateName: 'Maharashtra' },
    issues: [{ code: 'HISTORICAL_YEAR', severity: 'warning' }],
  })
  expect(row.issues[0]?.message).toContain(year)
  expect(fields(row)[3]).toBe('Check year')
  expect(toCsv(batch.rows)).toContain('"Check year"')
  expect(renderToStaticMarkup(<Results batch={batch} />)).toContain('Check year')
})

test.each(['1850', '1851', '1931', '2026'])(
  'allows %s at or above the review threshold',
  async (year) => {
    const batch = await validateBatch([withYear(year)], 2026)
    expect(batch.rows[0]).toMatchObject({
      status: 'valid',
      decoded: { incorporationYear: Number(year) },
    })
  },
)

test('keeps year errors distinct from historical warnings and LLPs', async () => {
  const batch = await validateBatch(
    ['0000', '2027', '15OO'].map(withYear).concat('AAA-1500', withYear('1500').replace('PLC', 'PL1')),
    2026,
  )
  expect(batch.rows.map((r) => r.status)).toEqual(['invalid', 'invalid', 'invalid', 'valid', 'invalid'])
  expect(batch.rows[3]?.decoded?.incorporationYear).toBeNull()
  expect(batch.rows[4]?.decoded).toBeNull()
})
