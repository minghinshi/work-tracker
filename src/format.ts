/** Formats a duration as e.g. "2 h 30 min", "45 min", or "0 min". */
export function formatDuration(ms: number): string {
  if (ms <= 0) return '0 min'
  let hours = Math.floor(ms / 3_600_000)
  let minutes = Math.round((ms % 3_600_000) / 60_000)
  if (minutes === 60) {
    hours += 1
    minutes = 0
  }
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`
}

/** Epoch ms of local midnight for the day containing `ts`. */
export function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Epoch ms of local midnight on the Sunday of the week containing `ts`. */
export function startOfWeek(ts: number): number {
  const d = new Date(startOfDay(ts))
  const daysSinceSunday = d.getDay() // Sunday = 0, matching the heatmap grid
  d.setDate(d.getDate() - daysSinceSunday)
  return d.getTime()
}
