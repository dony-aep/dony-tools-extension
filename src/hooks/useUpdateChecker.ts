import { useCallback, useEffect, useState } from 'react'

const GITHUB_OWNER = 'dony-aep'
const GITHUB_REPO = 'dony-tools-extension'
const API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`

/** `failed`: offline, rate-limited or timed out. The panel says so instead of staying silent. */
export type UpdateStatus = 'checking' | 'current' | 'available' | 'failed'

export interface UpdateInfo {
  status: UpdateStatus
  hasUpdate: boolean
  latestVersion: string | null
  releaseUrl: string | null
  /** When GitHub last answered, or null if it never did this session. */
  checkedAt: Date | null
  /** Asks GitHub again. Ignored while a check is running. */
  recheck: () => void
}

type Result = Omit<UpdateInfo, 'recheck'>

/**
 * Compare two semver strings. Returns true if `latest` is newer than `current`.
 */
function isNewer(current: string, latest: string): boolean {
  const c = current.replace(/^v/, '').split('.').map(Number)
  const l = latest.replace(/^v/, '').split('.').map(Number)
  for (let i = 0; i < Math.max(c.length, l.length); i++) {
    const cv = c[i] || 0
    const lv = l[i] || 0
    if (lv > cv) return true
    if (lv < cv) return false
  }
  return false
}

const TIMEOUT_MS = 8000

/**
 * The answer, kept for the whole panel session.
 *
 * The dock asks once when the panel loads, to show the update dot, and StrictMode mounts
 * it twice in development. GitHub allows 60 unauthenticated requests per hour and per IP,
 * and there is nothing to gain from spending them on a version number that cannot change
 * while the panel is open. Only "Check again" asks a second time.
 */
let pending: Promise<Result> | null = null

function fetchLatest(currentVersion: string): Promise<Result> {
  // A hung request would otherwise leave About on "checking" for as long as the panel
  // stays open. AbortController is Chromium 66 and the floor here is 88.
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)

  return fetch(API_URL, {
    headers: { Accept: 'application/vnd.github.v3+json' },
    signal: controller.signal,
  })
    .then((res) => {
      if (!res.ok) throw new Error('API ' + res.status)
      return res.json()
    })
    .then((data: { tag_name: string; html_url: string }): Result => {
      window.clearTimeout(timer)
      const hasUpdate = isNewer(currentVersion, data.tag_name)
      return {
        status: hasUpdate ? 'available' : 'current',
        hasUpdate,
        latestVersion: data.tag_name.replace(/^v/, ''),
        releaseUrl: data.html_url,
        checkedAt: new Date(),
      }
    })
    .catch((): Result => {
      window.clearTimeout(timer)
      // Not cached: the next check is allowed to try again.
      pending = null
      return { status: 'failed', hasUpdate: false, latestVersion: null, releaseUrl: null, checkedAt: null }
    })
}

const CHECKING: Result = { status: 'checking', hasUpdate: false, latestVersion: null, releaseUrl: null, checkedAt: null }

/**
 * Checks the latest GitHub Release against the current version. Never throws and never
 * interrupts the panel: a failed check is a status, shown only where the user looks for it.
 */
export function useUpdateChecker(currentVersion: string): UpdateInfo {
  const [state, setState] = useState<Result>(CHECKING)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    if (!pending) pending = fetchLatest(currentVersion)
    pending.then((info) => {
      if (!cancelled) setState(info)
    })
    return () => {
      cancelled = true
    }
  }, [currentVersion, attempt])

  const busy = state.status === 'checking'
  const recheck = useCallback(() => {
    if (busy) return
    pending = null
    setState((prev) => ({ ...prev, status: 'checking' }))
    setAttempt((n) => n + 1)
  }, [busy])

  return { ...state, recheck }
}
