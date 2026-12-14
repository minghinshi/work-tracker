<script setup lang="ts">
import { computed } from 'vue'
import type { Session } from '../types'

const props = defineProps<{ sessions: Session[] }>()

const WINDOW_DAYS = 90

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** One label per day row, Sunday first; only Mon/Wed/Fri are labelled. */
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', '']

type Level = 0 | 1 | 2 | 3 | 4

interface DayCell {
  ts: number
  level: Level
  ms: number
  count: number
}

interface WeekColumn {
  monthLabel: string
  days: DayCell[]
}

function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function levelFor(ms: number, maxMs: number): Level {
  if (ms <= 0 || maxMs <= 0) return 0
  const ratio = ms / maxMs
  if (ratio >= 0.75) return 4
  if (ratio >= 0.5) return 3
  if (ratio >= 0.25) return 2
  return 1
}

const columns = computed<WeekColumn[]>(() => {
  const byDay = new Map<number, { ms: number; count: number }>()
  for (const session of props.sessions) {
    const key = startOfDay(session.start)
    const entry = byDay.get(key) ?? { ms: 0, count: 0 }
    entry.ms += session.elapsed
    entry.count += 1
    byDay.set(key, entry)
  }

  const today = startOfDay(Date.now())
  const firstDate = new Date(today)
  firstDate.setDate(firstDate.getDate() - (WINDOW_DAYS - 1))
  const firstDay = startOfDay(firstDate.getTime())

  // Align the grid to start on a Sunday.
  const gridStartDate = new Date(firstDay)
  while (gridStartDate.getDay() !== 0) {
    gridStartDate.setDate(gridStartDate.getDate() - 1)
  }

  const cells: DayCell[] = []
  const cursor = new Date(startOfDay(gridStartDate.getTime()))
  while (cursor.getTime() <= today) {
    const ts = startOfDay(cursor.getTime())
    const entry = byDay.get(ts)
    cells.push({
      ts,
      level: 0,
      ms: entry?.ms ?? 0,
      count: entry?.count ?? 0,
    })
    cursor.setDate(cursor.getDate() + 1)
  }

  const maxMs = Math.max(0, ...cells.map((c) => c.ms))
  for (const cell of cells) {
    cell.level = levelFor(cell.ms, maxMs)
  }

  const result: WeekColumn[] = []
  let previousMonth = -1
  for (let i = 0; i < cells.length; i += 7) {
    const days = cells.slice(i, i + 7)
    const first = days[0]
    if (first === undefined) break
    const month = new Date(first.ts).getMonth()
    const monthLabel = month !== previousMonth ? (MONTHS[month] ?? '') : ''
    previousMonth = month
    result.push({ monthLabel, days })
  }
  return result
})

function tooltip(cell: DayCell): string {
  const date = new Date(cell.ts).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  if (cell.ms === 0) return `${date} — no work`
  let hours = Math.floor(cell.ms / 3_600_000)
  let minutes = Math.round((cell.ms % 3_600_000) / 60_000)
  if (minutes === 60) {
    hours += 1
    minutes = 0
  }
  const amount = hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`
  const sessions = cell.count === 1 ? '1 session' : `${cell.count} sessions`
  return `${amount} · ${sessions} · ${date}`
}
</script>

<template>
  <section class="heatmap">
    <div class="heatmap-grid">
      <div class="heatmap-weekdays" aria-hidden="true">
        <span class="heatmap-month"></span>
        <span v-for="(label, i) in DAY_LABELS" :key="i" class="heatmap-weekday">{{ label }}</span>
      </div>
      <div v-for="(column, ci) in columns" :key="ci" class="heatmap-column">
        <span class="heatmap-month">{{ column.monthLabel }}</span>
        <span
          v-for="cell in column.days"
          :key="cell.ts"
          class="heatmap-cell"
          :class="`heatmap-level-${cell.level}`"
          :title="tooltip(cell)"
        ></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.heatmap {
  overflow-x: auto;
}

.heatmap-grid {
  display: flex;
  gap: 3px;
  width: fit-content;
}

.heatmap-column {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.heatmap-weekdays {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-right: 3px;
}

.heatmap-month {
  /* Definite width so the label text does not widen its column; the text
     overflows to the right instead. */
  width: 12px;
  height: 15px;
  font-size: 10px;
  line-height: 15px;
  white-space: nowrap;
}

.heatmap-weekday {
  height: 12px;
  font-size: 10px;
  line-height: 12px;
}

.heatmap-cell {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  background: var(--heatmap-0);
}

.heatmap-level-1 {
  background: var(--heatmap-1);
}

.heatmap-level-2 {
  background: var(--heatmap-2);
}

.heatmap-level-3 {
  background: var(--heatmap-3);
}

.heatmap-level-4 {
  background: var(--heatmap-4);
}
</style>
