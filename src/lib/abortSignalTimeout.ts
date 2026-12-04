/**
 * `AbortSignal.timeout()` for engines that lack it.
 *
 * react-aria-components calls it without checking, when a field takes focus inside an
 * overlay on a device that reports touch points (`navigator.maxTouchPoints > 0`, which a
 * Windows laptop with a touch screen does). The API arrived in Chromium 103 and the floor
 * here is CEP 11, Chromium 88, where the call throws a TypeError and the overlay never
 * finishes opening.
 *
 * The abort carries no reason: `AbortController.abort(reason)` is Chromium 98, and
 * react-aria only reads `signal.aborted`.
 */
export function installAbortSignalTimeout(target: { AbortSignal?: unknown; AbortController?: unknown } = window): boolean {
  const Signal = target.AbortSignal as { timeout?: unknown } | undefined
  const Controller = target.AbortController as (new () => AbortController) | undefined
  if (!Signal || !Controller || typeof Signal.timeout === 'function') return false
  Signal.timeout = (ms: number): AbortSignal => {
    const controller = new Controller()
    setTimeout(() => controller.abort(), ms)
    return controller.signal
  }
  return true
}
