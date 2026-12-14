import { computed, ref } from 'vue'
import { notifyCompletion, requestPermissionAndVerify } from './notifications'
import {
  loadSessions,
  loadStaged,
  loadTargetMinutes,
  saveSessions,
  saveStaged,
  saveTargetMinutes,
} from './storage'
import type { PausedStaged, RunningStaged, Session, Staged } from './types'

export type TimerStatus = 'idle' | 'running' | 'paused'

const TICK_MS = 250

const staged = ref<Staged | null>(loadStaged())
const now = ref(Date.now())

export const sessions = ref<Session[]>(loadSessions())
export const status = ref<TimerStatus>(staged.value === null ? 'idle' : staged.value.state)
export const targetMinutes = ref(loadTargetMinutes())

/** Remaining countdown in milliseconds. */
export const remainingMs = computed(() => {
  const s = staged.value
  if (s === null) return targetMinutes.value * 60_000
  if (s.state === 'paused') return s.remaining
  return Math.max(0, s.endTs - now.value)
})

let tickHandle: ReturnType<typeof setInterval> | undefined

function startTicking(): void {
  if (tickHandle !== undefined) return
  now.value = Date.now()
  tickHandle = setInterval(() => {
    now.value = Date.now()
    if (staged.value?.state === 'running' && now.value >= staged.value.endTs) {
      complete(false)
    }
  }, TICK_MS)
}

function stopTicking(): void {
  if (tickHandle !== undefined) {
    clearInterval(tickHandle)
    tickHandle = undefined
  }
}

function storeSession(session: Session, completedWhileAway: boolean): void {
  sessions.value = [...sessions.value, session].sort((a, b) => a.start - b.start)
  saveSessions(sessions.value)
  notifyCompletion(session, completedWhileAway)
}

function clearStaged(): void {
  staged.value = null
  saveStaged(null)
  status.value = 'idle'
  stopTicking()
}

/** Finalizes a running staged session. `endTs` is the true zero-crossing moment. */
function complete(completedWhileAway: boolean): void {
  const s = staged.value
  if (s === null || s.state !== 'running') return
  const session: Session = {
    start: s.start,
    end: s.endTs,
    elapsed: s.baseElapsed + (s.endTs - s.resumeTs),
  }
  clearStaged()
  storeSession(session, completedWhileAway)
}

export function start(): void {
  if (status.value !== 'idle') return
  const t = Date.now()
  staged.value = {
    state: 'running',
    start: t,
    baseElapsed: 0,
    resumeTs: t,
    endTs: t + targetMinutes.value * 60_000,
  }
  saveStaged(staged.value)
  status.value = 'running'
  startTicking()
  void requestPermissionAndVerify()
}

export function pause(): void {
  const s = staged.value
  if (s === null || s.state !== 'running') return
  const t = Date.now()
  const next: PausedStaged = {
    state: 'paused',
    start: s.start,
    baseElapsed: Math.min(s.baseElapsed + (t - s.resumeTs), s.baseElapsed + (s.endTs - s.resumeTs)),
    remaining: Math.max(0, s.endTs - t),
  }
  staged.value = next
  saveStaged(next)
  status.value = 'paused'
  stopTicking()
}

export function resume(): void {
  const s = staged.value
  if (s === null || s.state !== 'paused') return
  const t = Date.now()
  const next: RunningStaged = {
    state: 'running',
    start: s.start,
    baseElapsed: s.baseElapsed,
    resumeTs: t,
    endTs: t + s.remaining,
  }
  staged.value = next
  saveStaged(next)
  status.value = 'running'
  startTicking()
}

export function cancel(): void {
  if (status.value === 'idle') return
  if (!window.confirm('Cancel this session? The elapsed time will be discarded.')) return
  clearStaged()
}

/**
 * Sets the target session duration. Mid-session edits recompute the remaining
 * countdown; if the new target is at or below the already elapsed time, the
 * session completes immediately.
 */
export function setTargetMinutes(minutes: number): void {
  if (!Number.isFinite(minutes)) return
  const clamped = Math.min(Math.max(Math.round(minutes), 1), 1440)
  targetMinutes.value = clamped
  saveTargetMinutes(clamped)

  const s = staged.value
  if (s === null) return

  const elapsed = s.state === 'paused' ? s.baseElapsed : s.baseElapsed + (now.value - s.resumeTs)
  const newRemaining = clamped * 60_000 - elapsed

  if (newRemaining <= 0) {
    if (s.state === 'running') {
      complete(false)
    } else {
      // The countdown cannot hit zero while paused, so the completion moment
      // is the moment the target was shrunk below the elapsed time.
      const session: Session = { start: s.start, end: Date.now(), elapsed: s.baseElapsed }
      clearStaged()
      storeSession(session, false)
    }
    return
  }

  if (s.state === 'running') {
    const next: RunningStaged = { ...s, endTs: Date.now() + newRemaining }
    staged.value = next
    saveStaged(next)
  } else {
    const next: PausedStaged = { ...s, remaining: newRemaining }
    staged.value = next
    saveStaged(next)
  }
}

export function importSessions(list: Session[]): void {
  sessions.value = [...list].sort((a, b) => a.start - b.start)
  saveSessions(sessions.value)
}

// --- Initialization -------------------------------------------------------

// Fast-forward: complete a session whose countdown hit zero while the tab was
// closed. The recorded end time is the true zero-crossing moment.
if (staged.value !== null && staged.value.state === 'running') {
  now.value = Date.now()
  if (now.value >= staged.value.endTs) {
    complete(true)
  } else {
    status.value = 'running'
    startTicking()
  }
} else if (staged.value !== null && staged.value.state === 'paused') {
  status.value = 'paused'
}

// Re-check for completion as soon as the tab becomes visible again.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      now.value = Date.now()
      if (staged.value?.state === 'running' && now.value >= staged.value.endTs) {
        complete(false)
      }
    }
  })
}
