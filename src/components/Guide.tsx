import { useState } from 'react'
import { mca } from '../data/mca'
import { BookOpen, ExternalLink } from 'lucide-react'

const cin = [
  ['L', 'Listing'],
  ['24219', 'Industry'],
  ['HR', 'State'],
  ['1985', 'Year'],
  ['PLC', 'Type'],
  ['122802', 'Registration'],
]
const llp = [
  ['AAB', 'Letter series'],
  ['-', 'Hyphen'],
  ['9711', 'Four digits'],
]
export default function Guide() {
  const [isLlp, setLlp] = useState(false)
  const parts = isLlp ? llp : cin
  return (
    <aside className="guide">
      <div className="flex items-center gap-2">
        <BookOpen size={19} />
        <h2>Format guide</h2>
      </div>
      <div className="switch">
        {['CIN', 'LLPIN'].map((name, i) => (
          <button key={name} aria-pressed={Number(isLlp) === i} onClick={() => setLlp(!!i)}>
            {name}
          </button>
        ))}
      </div>
      <div className="example" aria-label={parts.map((p) => p[0]).join('')}>
        {parts.map(([value], i) => (
          <span key={value} className={'part p' + i}>
            {value}
          </span>
        ))}
      </div>
      <ul>
        {parts.map(([, label], i) => (
          <li key={label}>
            <i className={'p' + i} />
            {label}
          </li>
        ))}
      </ul>
      <p>
        {isLlp
          ? 'An LLPIN does not encode state or incorporation year. Both require a registry lookup.'
          : 'A CIN encodes listing, state, year and company type. Current details may differ.'}
      </p>
      <a href={isLlp ? mca.llpin : mca.cin} target="_blank" rel="noreferrer">
        Find {isLlp ? 'LLPIN' : 'CIN'} on MCA <ExternalLink size={14} />
      </a>
    </aside>
  )
}
