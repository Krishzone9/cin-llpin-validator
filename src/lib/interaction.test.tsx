import { expect, test, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Results from '../components/Results'
import { validateBatch } from './validateBatch'
import { filterRows } from './results'
import { canLoadSample } from './sample'

const examples = [
  'L24219HR1985PLC122802',
  'U40108CT2003SGC015822',
  'AAB-9711',
  'garbage',
  'U40108ZZ2003SGC015822',
]

test.each(['Listed', ' listed ', 'LISTED'])('search %s excludes unlisted rows', async (query) => {
  const { rows } = await validateBatch(examples)
  expect(filterRows(rows, query, 'all', 'all')).toEqual([rows[0]])
  expect(filterRows(rows, query, 'review', 'all')).toEqual([])
})
test('unlisted search combines with status, while state fragments still work', async () => {
  const { rows } = await validateBatch(examples)
  expect(filterRows(rows, 'UNLISTED', 'all', 'all')).toEqual([rows[1], rows[4]])
  expect(filterRows(rows, 'unlisted', 'review', 'CIN')).toEqual([rows[4]])
  expect(filterRows(rows, 'hary', 'all', 'all')).toEqual([rows[0]])
})
test.each([16, 17, 18, 200])('LLPIN with %i suffix digits keeps LLP diagnostics', async (size) => {
  const { rows } = await validateBatch(['aaa-' + '1'.repeat(size)])
  expect(rows[0]).toMatchObject({
    status: 'invalid',
    kind: 'LLPIN',
    decoded: null,
    issues: [{ code: 'INVALID_LLPIN_LENGTH' }, { code: 'INVALID_SUFFIX' }],
  })
})
test('preserves the existing list when replacement is cancelled', () => {
  const confirm = vi.fn(() => false)
  expect(canLoadSample('  AAA-1234', confirm)).toBe(false)
  expect(confirm).toHaveBeenCalledOnce()
})
test('loads a sample only after approval or with empty input', () => {
  const confirm = vi.fn(() => true)
  expect(canLoadSample('  ', confirm)).toBe(true)
  expect(confirm).not.toHaveBeenCalled()
  expect(canLoadSample('abc', confirm)).toBe(true)
  expect(confirm).toHaveBeenCalledOnce()
})
test('links directly to MCA Master Data Services without sending user input', async () => {
  const html = renderToStaticMarkup(<Results batch={await validateBatch(examples)} />)
  expect(html).toContain('href="https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html"')
  expect(html).not.toContain('href="https://www.mca.gov.in/"')
})
