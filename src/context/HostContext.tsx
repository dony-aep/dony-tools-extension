import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useApp } from './AppContext'
import { parseActionResult, parseHostContext, type HostContext } from '../lib/hostContext'

interface HostContextValue {
  /** null while unknown: tools must not block on it. */
  context: HostContext | null
  refresh: () => void
  /**
   * Runs a host action and reads the context it leaves, in one evalScript.
   * `call` is the action as the namespace exposes it, e.g. `moveAnchorPoint("top", 0, 0)`.
   */
  act: (call: string) => Promise<string>
}

const Ctx = createContext<HostContextValue | null>(null)

/*
 * After Effects fires no selection event a CEP panel can hear, so the panel asks when the
 * answer is about to matter: when the pointer comes back from the timeline, when the panel
 * gets focus and when a tool opens. Each ask is one evalScript, which freezes the host
 * while it runs, so asks never overlap and pointer asks closer than the floor are folded
 * into one that runs when the floor ends. None is dropped: a dropped ask leaves the header
 * naming a comp or a selection that is no longer there.
 */
const POINTER_FLOOR_MS = 400

export function HostContextProvider({ children }: { children: ReactNode }) {
  const { evalHostScript } = useApp()
  const [context, setContext] = useState<HostContext | null>(null)
  const inFlight = useRef(false)
  const pending = useRef(false)
  const lastAsk = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  // Each answer carries the number of the request that produced it. An answer older than
  // the last one applied is stale and ignored, e.g. a read that finishes after an action.
  const seq = useRef(0)
  const applied = useRef(0)

  const apply = useCallback((id: number, next: HostContext | null) => {
    if (id < applied.current) return
    applied.current = id
    setContext(next)
  }, [])

  const refresh = useCallback(() => {
    if (inFlight.current) {
      pending.current = true
      return
    }
    inFlight.current = true
    pending.current = false
    lastAsk.current = Date.now()
    const id = ++seq.current
    const settle = () => {
      inFlight.current = false
      if (pending.current) refresh()
    }
    // Not .finally(): nobody awaits refresh(), so a failed read must be swallowed here
    // instead of surfacing as an unhandled rejection.
    evalHostScript('getContext()')
      .then((raw) => apply(id, parseHostContext(raw)))
      .then(settle, settle)
  }, [evalHostScript, apply])

  const act = useCallback(
    async (call: string): Promise<string> => {
      const id = ++seq.current
      const raw = await evalHostScript(`withContext(ns.${call})`)
      const { result, context: next } = parseActionResult(raw)
      apply(id, next)
      return result
    },
    [evalHostScript, apply],
  )

  useEffect(() => {
    refresh()
    const onEnter = () => {
      const wait = POINTER_FLOOR_MS - (Date.now() - lastAsk.current)
      if (wait <= 0) {
        refresh()
        return
      }
      if (timer.current === undefined) {
        timer.current = window.setTimeout(() => {
          timer.current = undefined
          refresh()
        }, wait)
      }
    }
    document.documentElement.addEventListener('mouseenter', onEnter)
    window.addEventListener('focus', onEnter)
    return () => {
      document.documentElement.removeEventListener('mouseenter', onEnter)
      window.removeEventListener('focus', onEnter)
      if (timer.current !== undefined) window.clearTimeout(timer.current)
      timer.current = undefined
    }
  }, [refresh])

  const value = useMemo(() => ({ context, refresh, act }), [context, refresh, act])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useHostContext(): HostContextValue {
  const value = useContext(Ctx)
  if (!value) throw new Error('useHostContext must be used within HostContextProvider')
  return value
}
