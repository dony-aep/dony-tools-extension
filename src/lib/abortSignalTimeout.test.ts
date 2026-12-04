import { describe, it, expect, vi } from 'vitest'
import { installAbortSignalTimeout } from './abortSignalTimeout'

describe('installAbortSignalTimeout', () => {
  it('leaves a native implementation alone', () => {
    const native = () => new AbortController().signal
    const target = { AbortSignal: { timeout: native }, AbortController }
    expect(installAbortSignalTimeout(target)).toBe(false)
    expect(target.AbortSignal.timeout).toBe(native)
  })

  it('adds one that aborts after the delay when the engine has none', () => {
    vi.useFakeTimers()
    const target: { AbortSignal: { timeout?: (ms: number) => AbortSignal }; AbortController: typeof AbortController } = {
      AbortSignal: {},
      AbortController,
    }
    expect(installAbortSignalTimeout(target)).toBe(true)
    const signal = target.AbortSignal.timeout!(100)
    expect(signal.aborted).toBe(false)
    vi.advanceTimersByTime(100)
    expect(signal.aborted).toBe(true)
    vi.useRealTimers()
  })
})
