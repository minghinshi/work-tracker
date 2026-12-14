import type { ExportFile, PausedStaged, RunningStaged, Session, Staged } from './types'

const SESSIONS_KEY = 'work-tracker.sessions.v1'
const STAGED_KEY = 'work-tracker.staged.v1'
const TARGET_KEY = 'work-tracker.target.v1'

export const DEFAULT_TARGET_MINUTES = 30

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Record<string, unknown>
  return (
    isFiniteNumber(s.start) &&
    isFiniteNumber(s.end) &&
    isFiniteNumber(s.elapsed) &&
    s.end >= s.start &&
    s.elapsed >= 0 &&
    s.elapsed <= s.end - s.start
  )
}

function sortSessions(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => a.start - b.start)
}

export function loadSessions(): Session[] {
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY)
    if (raw === null) return []
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return sortSessions(data.filter(isSession))
  } catch {
    return []
  }
}

export function saveSessions(sessions: Session[]): void {
  window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions))
}

function isRunningStaged(value: unknown): value is RunningStaged {
  if (typeof value !== 'object' || value === null) return false
  const s = value as RunningStaged
  return (
    s.state === 'running' &&
    isFiniteNumber(s.start) &&
    isFiniteNumber(s.baseElapsed) &&
    s.baseElapsed >= 0 &&
    isFiniteNumber(s.resumeTs) &&
    isFiniteNumber(s.endTs) &&
    s.endTs >= s.start &&
    s.resumeTs <= s.endTs
  )
}

function isPausedStaged(value: unknown): value is PausedStaged {
  if (typeof value !== 'object' || value === null) return false
  const s = value as PausedStaged
  return (
    s.state === 'paused' &&
    isFiniteNumber(s.start) &&
    isFiniteNumber(s.baseElapsed) &&
    s.baseElapsed >= 0 &&
    isFiniteNumber(s.remaining) &&
    s.remaining >= 0
  )
}

export function loadStaged(): Staged | null {
  try {
    const raw = window.localStorage.getItem(STAGED_KEY)
    if (raw === null) return null
    const data: unknown = JSON.parse(raw)
    if (isRunningStaged(data) || isPausedStaged(data)) return data
    return null
  } catch {
    return null
  }
}

export function saveStaged(staged: Staged | null): void {
  if (staged === null) {
    window.localStorage.removeItem(STAGED_KEY)
  } else {
    window.localStorage.setItem(STAGED_KEY, JSON.stringify(staged))
  }
}

function clampMinutes(minutes: number): number {
  return Math.min(Math.max(Math.round(minutes), 1), 1440)
}

export function loadTargetMinutes(): number {
  try {
    const raw = window.localStorage.getItem(TARGET_KEY)
    if (raw === null) return DEFAULT_TARGET_MINUTES
    const value = Number(raw)
    return Number.isFinite(value) ? clampMinutes(value) : DEFAULT_TARGET_MINUTES
  } catch {
    return DEFAULT_TARGET_MINUTES
  }
}

export function saveTargetMinutes(minutes: number): void {
  window.localStorage.setItem(TARGET_KEY, String(clampMinutes(minutes)))
}

export function exportJson(sessions: Session[]): string {
  const file: ExportFile = {
    version: 1,
    exportedAt: new Date().toISOString(),
    sessions,
  }
  return JSON.stringify(file, null, 2)
}

/** Parses imported JSON text into a validated, sorted session list. Throws on invalid input. */
export function parseImport(text: string): Session[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('the file is not valid JSON')
  }

  let raw: unknown
  if (Array.isArray(data)) {
    raw = data
  } else if (
    typeof data === 'object' &&
    data !== null &&
    Array.isArray((data as ExportFile).sessions)
  ) {
    raw = (data as ExportFile).sessions
  } else {
    throw new Error('expected an object with a "sessions" array or a bare array of sessions')
  }

  const sessions = sortSessions((raw as unknown[]).filter(isSession))
  if (sessions.length === 0) {
    throw new Error('no valid sessions found')
  }
  return sessions
}
