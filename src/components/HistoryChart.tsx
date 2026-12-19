import { Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { setsLabel, shortDay, t, weekRange } from '../i18n/ca'
import { bandFor } from '../lib/bands'
import { thresholdsUpTo } from '../lib/history'
import type { Band, DayString } from '../types'

export interface ChartPoint {
  weekStart: DayString
  sets: number
}

interface Props {
  label: string
  points: ChartPoint[]
  bands: Band[]
  target: number
}

/** Weekly sets of one muscle over the colours of the thresholds. Loaded apart: the library is big. */
export default function HistoryChart({ label, points, bands, target }: Props) {
  const highest = Math.max(target, ...points.map((p) => p.sets))
  const thresholds = thresholdsUpTo(bands, highest)
  const top = Math.max(highest, ...thresholds) + 1
  const sorted = [...bands].sort((a, b) => a.min - b.min)

  return (
    <div className="chart" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={270}>
        <LineChart data={points} margin={{ top: 8, right: 18, bottom: 0, left: 4 }} accessibilityLayer={false}>
          {sorted.map((band, i) => {
            const end = Math.min(top, sorted[i + 1]?.min ?? top)
            return band.min < end && <ReferenceArea key={band.id} y1={band.min} y2={end} fill={band.color} fillOpacity={0.13} stroke="none" />
          })}
          {thresholds.map((min) => (
            <ReferenceLine key={min} y={min} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="6 4" strokeOpacity={0.7} />
          ))}
          <XAxis dataKey="weekStart" tickFormatter={shortDay} tick={{ fill: 'var(--muted)', fontSize: 12 }} stroke="var(--line)" tickLine={false} interval="equidistantPreserveStart" minTickGap={14} />
          <YAxis width={30} domain={[0, top]} ticks={[0, ...thresholds]} interval={0} tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ stroke: 'var(--muted)', strokeWidth: 1 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as ChartPoint | undefined
              if (!active || !point) return null
              return (
                <div className="chart-tip">
                  <strong>{setsLabel(point.sets)}</strong>
                  <span>{weekRange(point.weekStart)}</span>
                  <span>{t.target(target)}</span>
                </div>
              )
            }}
          />
          <Line
            dataKey="sets"
            type="linear"
            stroke="var(--text)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            isAnimationActive={false}
            dot={({ cx, cy, payload }) => (
              <circle key={payload.weekStart} cx={cx} cy={cy} r={5} fill={bandFor(payload.sets, bands)?.color ?? 'var(--muted)'} stroke="var(--surface)" strokeWidth={2} />
            )}
            activeDot={{ r: 7, fill: 'var(--text)', stroke: 'var(--surface)', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
