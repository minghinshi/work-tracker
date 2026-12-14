<script setup lang="ts">
import {
  cancel,
  pause,
  remainingMs,
  resume,
  setTargetMinutes,
  start,
  status,
  targetMinutes,
} from '../timer'

function onTargetChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const value = Number(input.value)
  if (Number.isFinite(value)) setTargetMinutes(value)
  input.value = String(targetMinutes.value)
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}
</script>

<template>
  <section class="timer">
    <div class="timer-clock">{{ formatClock(remainingMs) }}</div>
    <div class="timer-controls">
      <label class="timer-duration">
        <input
          type="number"
          :value="targetMinutes"
          min="1"
          max="1440"
          step="1"
          @change="onTargetChange"
        />
        <span>min</span>
      </label>
      <button v-if="status === 'idle'" class="button-primary" type="button" @click="start">
        Start
      </button>
      <template v-else>
        <button v-if="status === 'running'" type="button" @click="pause">Pause</button>
        <button v-else type="button" @click="resume">Resume</button>
        <button class="button-danger" type="button" @click="cancel">Cancel</button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.timer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.timer-clock {
  font-size: 4.5rem;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
  line-height: 1;
}

.timer-controls {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.timer-duration {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-variant-numeric: tabular-nums;
}

.timer-duration input {
  width: 4.5rem;
  padding: 0.35rem 0.5rem;
  text-align: right;
}
</style>
