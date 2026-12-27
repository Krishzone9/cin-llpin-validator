import { renderToStaticMarkup } from 'react-dom/server'
import { Check } from 'lucide-react'
import { expect, test } from 'vitest'

test('React renders a Lucide icon from TSX in the Node test environment', () => {
  const svg = renderToStaticMarkup(<Check size={16} />)
  expect(svg).toContain('<svg')
  expect(svg).toContain('width="16"')
})
