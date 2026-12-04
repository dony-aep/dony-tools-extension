/** What a layer is, as `layerKind()` in the host names it. */
export type LayerKind =
  | 'footage'
  | 'precomp'
  | 'solid'
  | 'null'
  | 'adjustment'
  | 'text'
  | 'shape'
  | 'camera'
  | 'light'

const LAYER_KINDS: readonly string[] = ['footage', 'precomp', 'solid', 'null', 'adjustment', 'text', 'shape', 'camera', 'light']

/** Layers with no pixels of their own: nothing for Twixtor to retime. */
export function hasPixels(kind: LayerKind | undefined): boolean {
  return kind !== 'null' && kind !== 'adjustment' && kind !== 'camera' && kind !== 'light'
}

/**
 * What `getContext()` in the host reports: the active comp and its selection.
 *
 * `null` means unknown (outside After Effects, or the call failed). The tools must treat
 * unknown as "do not block": only a context that says there is no comp or no layer may
 * disable an action.
 */
export interface HostContext {
  comp: { name: string; width: number; height: number; fps: number } | null
  layers: number
  /** Number of selected layers that Twixtor can retime based on their type. */
  layersWithFrames?: number
  /** `kind` is missing when an older host answered; treat that as footage. */
  layer?: { name: string; duration: number; fps?: number; kind?: LayerKind }
  /** Anchor point of the only selected layer, as a fraction of its bounds. */
  anchor?: { x: number; y: number }
}

const isNum = (v: unknown): v is number => typeof v === 'number' && isFinite(v)

export function parseHostContext(raw: string): HostContext | null {
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, any>
  // Without a layer count the answer cannot tell a failure from an empty selection, and an
  // empty selection disables actions. Treat it as unknown.
  if (!isNum(d.layers)) return null
  const out: HostContext = { comp: null, layers: d.layers }
  if (Number.isInteger(d.layersWithFrames) && d.layersWithFrames >= 0 && d.layersWithFrames <= out.layers) {
    out.layersWithFrames = d.layersWithFrames
  }

  const c = d.comp
  if (c && typeof c.name === 'string' && isNum(c.width) && isNum(c.height) && isNum(c.fps)) {
    out.comp = { name: c.name, width: c.width, height: c.height, fps: c.fps }
  }
  const l = d.layer
  if (l && typeof l.name === 'string' && isNum(l.duration)) {
    out.layer = { name: l.name, duration: l.duration }
    if (isNum(l.fps)) out.layer.fps = l.fps
    if (typeof l.kind === 'string' && LAYER_KINDS.indexOf(l.kind) !== -1) out.layer.kind = l.kind as LayerKind
  }
  const a = d.anchor
  if (a && isNum(a.x) && isNum(a.y)) out.anchor = { x: a.x, y: a.y }
  return out
}

/**
 * Reads what `withContext()` in the host returns: the action's own result and the context
 * after it. A malformed answer keeps the action's result empty and the context unknown.
 */
export function parseActionResult(raw: string): { result: string; context: HostContext | null } {
  try {
    const data = JSON.parse(raw) as { r?: unknown; c?: unknown }
    return {
      result: typeof data.r === 'string' ? data.r : '',
      context: typeof data.c === 'string' ? parseHostContext(data.c) : null,
    }
  } catch {
    return { result: '', context: null }
  }
}

/** One decimal, as After Effects shows seconds in the Info panel. */
export function formatSeconds(seconds: number): string {
  return `${(Math.round(seconds * 10) / 10).toFixed(1)} s`
}

/** Length of a clip after Twixtor plays it at `speedPercent`. */
export function retimedDuration(seconds: number, speedPercent: number): number | null {
  if (!(speedPercent > 0)) return null
  return (seconds * 100) / speedPercent
}

/** Frame rates read like the host shows them: 30, 29.97, 23.976. */
export function formatFps(fps: number): string {
  return String(Math.round(fps * 1000) / 1000)
}
