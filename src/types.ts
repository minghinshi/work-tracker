/** A fully completed work session. */
export interface Session {
  /** Epoch milliseconds — when the session started. */
  start: number
  /** Epoch milliseconds — when the countdown hit zero. */
  end: number
  /** Accumulated working time in milliseconds, excluding paused time. */
  elapsed: number
}

/** A session that has been started but not completed yet. */
export interface RunningStaged {
  state: 'running'
  start: number
  /** Working time accumulated before the current (re)start, excluding pauses. */
  baseElapsed: number
  /** Epoch milliseconds of the current (re)start. */
  resumeTs: number
  /** Epoch milliseconds when the countdown will hit zero. */
  endTs: number
}

/** A staged session that is currently paused. */
export interface PausedStaged {
  state: 'paused'
  start: number
  /** Working time accumulated so far, excluding pauses. */
  baseElapsed: number
  /** Remaining countdown in milliseconds. */
  remaining: number
}

export type Staged = RunningStaged | PausedStaged

/** The shape of an exported JSON file. */
export interface ExportFile {
  version: 1
  exportedAt: string
  sessions: Session[]
}
