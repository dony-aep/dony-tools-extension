import { useCallback, useEffect, useState } from 'react'
import { CUSTOM, matchFps, matchResolution } from '../lib/presets'
import {
  DEFAULT_FORM,
  compsFromPreset,
  formatDuration,
  formFromPreset,
  uniqueFolderName,
  parseDuration,
  resizeComps,
  type CompEntry,
  type SetupForm,
  type SetupSettings,
} from '../lib/setup'

const MAX_COMPS = 50

const defaultComps = () => resizeComps([], parseInt(DEFAULT_FORM.numComps, 10))

/**
 * The form outlives the view. App.tsx unmounts the tool that is not shown, so without this
 * a trip to another tool threw away everything typed here. A panel reload clears it.
 */
let draft: { form: SetupForm; comps: CompEntry[] } | null = null

/**
 * State for the custom setup form.
 *
 * The two preset dropdowns are derived, not stored independently: typing a width updates
 * the resolution dropdown and vice versa, so they can never disagree with the fields. The
 * comp rows are always on screen, so their count is the form's comp count.
 */
export function useSetupForm() {
  const [form, setForm] = useState<SetupForm>(() => (draft ? draft.form : { ...DEFAULT_FORM }))
  const [comps, setComps] = useState<CompEntry[]>(() => (draft ? draft.comps : defaultComps()))

  useEffect(() => {
    draft = { form, comps }
  }, [form, comps])

  const resolutionDisplay = matchResolution(form.width, form.height, form.fps)
  const fpsDisplay = matchFps(form.fps)

  const setField = useCallback(<K extends keyof SetupForm>(key: K, value: SetupForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  /** Picking a resolution preset fills width, height and frame rate at once. */
  const applyResolutionPreset = useCallback((label: string) => {
    const dimensions = label.match(/(\d+)x(\d+)/)
    const fps = label.match(/(\d+(?:\.\d+)?)\s*fps/)
    setForm((prev) => ({
      ...prev,
      width: dimensions ? dimensions[1] : prev.width,
      height: dimensions ? dimensions[2] : prev.height,
      fps: fps ? fps[1] : prev.fps,
    }))
  }, [])

  const applyFpsPreset = useCallback((value: string) => {
    setForm((prev) => ({ ...prev, fps: value }))
  }, [])

  const swapSize = useCallback(() => {
    setForm((prev) => ({ ...prev, width: prev.height, height: prev.width }))
  }, [])

  /** Applies a typed `h:mm:ss`. Returns false, and changes nothing, when it does not parse. */
  const setDuration = useCallback((text: string): boolean => {
    const parsed = parseDuration(text)
    if (!parsed) return false
    setForm((prev) => ({ ...prev, ...parsed }))
    return true
  }, [])

  // ── Folders ──
  const addFolder = useCallback(() => {
    setForm((prev) => ({ ...prev, folders: [...prev.folders, uniqueFolderName(prev.folders)] }))
  }, [])

  // A comp filed in a folder follows it when the folder is renamed or removed.
  const renameFolder = useCallback(
    (index: number, name: string) => {
      const old = (form.folders[index] ?? '').trim()
      setForm((prev) => {
        const folders = [...prev.folders]
        folders[index] = name
        return { ...prev, folders }
      })
      // Compared and stored trimmed, the way the folder dropdown and the host see names.
      if (old !== '') {
        setComps((rows) => rows.map((c) => (c.folder === old ? { ...c, folder: name.trim() } : c)))
      }
    },
    [form.folders],
  )

  const removeFolder = useCallback(
    (index: number) => {
      const removed = (form.folders[index] ?? '').trim()
      setForm((prev) => ({ ...prev, folders: prev.folders.filter((_, i) => i !== index) }))
      setComps((rows) => rows.map((c) => (c.folder === removed ? { ...c, folder: '' } : c)))
    },
    [form.folders],
  )

  // ── Comps ──
  const setCompCount = useCallback((count: number) => {
    const total = Math.max(1, Math.min(MAX_COMPS, count))
    setComps((prev) => resizeComps(prev, total))
    setForm((prev) => ({ ...prev, numComps: String(total) }))
  }, [])

  const setCompField = useCallback((index: number, key: keyof CompEntry, value: string) => {
    setComps((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [key]: value }
      return next
    })
  }, [])

  // ── Whole-form operations ──
  const loadFromPreset = useCallback((stored: Partial<SetupSettings>) => {
    const next = formFromPreset(stored)
    const entries = compsFromPreset(stored)
    const rows = entries.length > 0 ? entries : resizeComps([], parseInt(next.numComps, 10) || 1)
    setForm({ ...next, numComps: String(rows.length) })
    setComps(rows)
  }, [])

  const reset = useCallback(() => {
    setForm({ ...DEFAULT_FORM })
    setComps(defaultComps())
  }, [])

  return {
    form,
    setField,
    resolutionDisplay,
    fpsDisplay,
    duration: formatDuration(form),
    applyResolutionPreset,
    applyFpsPreset,
    swapSize,
    setDuration,
    addFolder,
    renameFolder,
    removeFolder,
    comps,
    setCompCount,
    setCompField,
    loadFromPreset,
    reset,
    CUSTOM,
  }
}
