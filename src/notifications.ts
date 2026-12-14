import type { Session } from './types'

export function notificationsSupported(): boolean {
  return typeof Notification !== 'undefined'
}

/**
 * Requests notification permission if needed. Sends a verification
 * notification when permission is granted for the first time.
 */
export async function requestPermissionAndVerify(): Promise<boolean> {
  if (!notificationsSupported()) return false
  if (Notification.permission === 'denied') return false
  if (Notification.permission === 'granted') return true

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false

  new Notification('Work Tracker', {
    body: 'Notifications are set up and working.',
  })
  return true
}

function formatDuration(ms: number): string {
  return `${Math.round(ms / 60_000)} min`
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function notifyCompletion(session: Session, completedWhileAway: boolean): void {
  if (!notificationsSupported() || Notification.permission !== 'granted') return

  const body = completedWhileAway
    ? `Session completed while you were away — ${formatDuration(session.elapsed)} logged (finished at ${formatTime(session.end)}).`
    : `Session complete — ${formatDuration(session.elapsed)} logged.`

  new Notification('Work Tracker', { body })
}
