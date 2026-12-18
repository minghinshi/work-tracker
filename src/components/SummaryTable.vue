<script setup lang="ts">
import { computed } from 'vue'
import { formatDuration, startOfDay, startOfWeek } from '../format'
import type { Session } from '../types'

const props = defineProps<{ sessions: Session[] }>()

interface SummaryRow {
  label: string
  ms: number
}

const rows = computed<SummaryRow[]>(() => {
  const today = startOfDay(Date.now())
  const week = startOfWeek(Date.now())
  const fourWeeks = (() => {
    const d = new Date(week)
    d.setDate(d.getDate() - 21)
    return d.getTime()
  })()

  const totals = { today: 0, week: 0, fourWeeks: 0 }
  // Sessions are bucketed by start time, consistent with the heatmap.
  for (const session of props.sessions) {
    if (session.start >= today) totals.today += session.elapsed
    if (session.start >= week) totals.week += session.elapsed
    if (session.start >= fourWeeks) totals.fourWeeks += session.elapsed
  }

  return [
    { label: 'Today', ms: totals.today },
    { label: 'This week', ms: totals.week },
    { label: 'Last 4 weeks', ms: totals.fourWeeks },
  ]
})
</script>

<template>
  <section>
    <table class="summary">
      <tbody>
        <tr v-for="row in rows" :key="row.label">
          <td class="summary-label">{{ row.label }}</td>
          <td class="summary-value">{{ formatDuration(row.ms) }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.summary-label {
  padding-right: 1.5rem;
}

.summary-value {
  font-variant-numeric: tabular-nums;
  text-align: right;
}
</style>
