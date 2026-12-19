import type { CSSProperties } from 'react'
import { bandFor } from '../lib/bands'
import type { Band } from '../types'

/** Exposes the band colour as --band, so the stylesheet can adapt it to the light theme. */
export const bandStyle = (sets: number, bands: Band[]): CSSProperties =>
  ({ '--band': bandFor(sets, bands)?.color }) as CSSProperties
