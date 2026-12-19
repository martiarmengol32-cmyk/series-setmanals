import { t } from '../i18n/ca'
import { bandStyle } from './bandStyle'
import type { Band } from '../types'

/** "4 → 10", each number in the colour of its band. */
export function Transition({ before, after, bands }: { before: number; after: number; bands: Band[] }) {
  return (
    <span className="transition" role="img" aria-label={t.fromTo(before, after)}>
      <span className="band-text" style={bandStyle(before, bands)}>{before}</span>
      <span className="muted">→</span>
      <span className="band-text" style={bandStyle(after, bands)}>{after}</span>
    </span>
  )
}
