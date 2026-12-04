/**
 * The custom setup form: its shape, its defaults, and the translation between
 * what the form holds (strings, because they come from text fields) and what
 * the host expects (numbers).
 *
 * Pure — no React, no CEP — so the conversions can be tested directly. The
 * modal used to inline all of this.
 */

export interface CompEntry {
  name: string
  /** Empty string means "no folder". */
  folder: string
}

/** Every field is a string: these are text inputs mid-edit, not numbers yet. */
export interface SetupForm {
  width: string
  height: string
  fps: string
  hours: string
  minutes: string
  seconds: string
  numComps: string
  folders: string[]
}

/** What `createCustomSetup` / `savePreset` receive. */
export interface SetupSettings {
  width: number
  height: number
  fps: number
  hours: number
  minutes: number
  seconds: number
  numComps: number
  folders: string[]
  compNames?: string[]
  compFolders?: string[]
}

export const DEFAULT_FORM: SetupForm = {
  width: '1920',
  height: '1080',
  fps: '30',
  hours: '0',
  minutes: '1',
  seconds: '0',
  numComps: '3',
  folders: ['Comps', 'Main Comps', 'Materials', 'Clips', 'Episodes'],
}

/** Blank and whitespace-only folder names never reach the host. */
export function cleanFolders(folders: string[]): string[] {
  const out: string[] = []
  for (const folder of folders) {
    const trimmed = folder.trim()
    if (trimmed !== '') out.push(trimmed)
  }
  return out
}

const toInt = (value: string, fallback = 0): number => {
  const n = parseInt(value, 10)
  return isNaN(n) ? fallback : n
}

const toFloat = (value: string, fallback = 0): number => {
  const n = parseFloat(value)
  return isNaN(n) ? fallback : n
}

/**
 * Converts the form into the host payload. `comps` is only included when the
 * user opened the names editor; otherwise the host names the comps itself.
 */
export function buildSettings(form: SetupForm, comps?: CompEntry[]): SetupSettings {
  const settings: SetupSettings = {
    width: toInt(form.width),
    height: toInt(form.height),
    fps: toFloat(form.fps),
    hours: toInt(form.hours),
    minutes: toInt(form.minutes),
    seconds: toInt(form.seconds),
    numComps: toInt(form.numComps),
    folders: cleanFolders(form.folders),
  }

  if (comps && comps.length > 0) {
    settings.compNames = comps.map((c) => c.name || 'Comp')
    // Trimmed like the folder list above, or "Clips " would match no folder the host made.
    settings.compFolders = comps.map((c) => c.folder.trim())
  }

  return settings
}

/** Rebuilds the form from a preset as stored by the host. */
export function formFromPreset(stored: Partial<SetupSettings> | null | undefined): SetupForm {
  if (!stored) return { ...DEFAULT_FORM }
  return {
    width: String(stored.width ?? DEFAULT_FORM.width),
    height: String(stored.height ?? DEFAULT_FORM.height),
    fps: String(stored.fps ?? DEFAULT_FORM.fps),
    hours: String(stored.hours ?? 0),
    minutes: String(stored.minutes ?? 0),
    seconds: String(stored.seconds ?? 0),
    numComps: String(stored.numComps ?? DEFAULT_FORM.numComps),
    folders: Array.isArray(stored.folders) ? [...stored.folders] : [...DEFAULT_FORM.folders],
  }
}

/** Rebuilds the comp-name rows from a preset, pairing names with folders. */
export function compsFromPreset(stored: Partial<SetupSettings> | null | undefined): CompEntry[] {
  const names = stored?.compNames
  if (!Array.isArray(names) || names.length === 0) return []
  const folders = Array.isArray(stored?.compFolders) ? stored.compFolders : []
  return names.map((name, i) => ({
    name: name || `Comp ${i + 1}`,
    folder: folders[i] || '',
  }))
}

/** "New Folder", or "New Folder 2", 3... when that name is taken. */
export function uniqueFolderName(folders: string[], base = 'New Folder'): string {
  const taken = folders.map((f) => f.trim())
  if (taken.indexOf(base) === -1) return base
  let n = 2
  while (taken.indexOf(`${base} ${n}`) !== -1) n++
  return `${base} ${n}`
}

/** Folder names a comp can be filed in: trimmed, blank ones out, each once. */
export function folderChoices(folders: string[]): string[] {
  const out: string[] = []
  for (const folder of cleanFolders(folders)) if (out.indexOf(folder) === -1) out.push(folder)
  return out
}

/** The form's three duration fields as one `h:mm:ss` string. */
export function formatDuration(form: Pick<SetupForm, 'hours' | 'minutes' | 'seconds'>): string {
  const total = toInt(form.hours) * 3600 + toInt(form.minutes) * 60 + toInt(form.seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => (n < 10 ? '0' + n : String(n))
  return `${h}:${pad(m)}:${pad(s)}`
}

/**
 * Reads what the user typed in the duration field. One number is seconds, two are
 * `m:ss` and three are `h:mm:ss`; overflow carries (`90` is 1:30). Returns null for
 * anything else, so the field can keep the last good value.
 */
export function parseDuration(text: string): Pick<SetupForm, 'hours' | 'minutes' | 'seconds'> | null {
  const parts = text.trim().split(':')
  if (parts.length < 1 || parts.length > 3) return null
  const nums: number[] = []
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null
    nums.push(parseInt(part, 10))
  }
  while (nums.length < 3) nums.unshift(0)
  const total = nums[0] * 3600 + nums[1] * 60 + nums[2]
  if (total <= 0) return null
  return {
    hours: String(Math.floor(total / 3600)),
    minutes: String(Math.floor((total % 3600) / 60)),
    seconds: String(total % 60),
  }
}

/**
 * Grows or shrinks the comp rows to `count`, keeping whatever the user already
 * typed in the rows that survive.
 */
export function resizeComps(existing: CompEntry[], count: number): CompEntry[] {
  const total = count > 0 ? count : 1
  const out: CompEntry[] = []
  for (let i = 0; i < total; i++) {
    out.push({
      name: existing[i]?.name || `Comp ${i + 1}`,
      folder: existing[i]?.folder || '',
    })
  }
  return out
}
