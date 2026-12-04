import { describe, it, expect } from 'vitest'
import { formatFps, formatSeconds, hasPixels, parseActionResult, parseHostContext, retimedDuration } from './hostContext'

describe('parseHostContext', () => {
  it('returns null for an empty or malformed answer', () => {
    expect(parseHostContext('')).toBeNull()
    expect(parseHostContext('not json')).toBeNull()
    expect(parseHostContext('42')).toBeNull()
  })

  it('reads a comp with no selection', () => {
    const ctx = parseHostContext('{"comp":{"name":"Main","width":1920,"height":1080,"fps":30},"layers":0}')
    expect(ctx).toEqual({ comp: { name: 'Main', width: 1920, height: 1080, fps: 30 }, layers: 0 })
  })

  it('reads the first layer and its anchor', () => {
    const ctx = parseHostContext(
      '{"comp":{"name":"Main","width":1920,"height":1080,"fps":30},"layers":1,' +
        '"layer":{"name":"clip_03.mp4","duration":4,"fps":23.976},"anchor":{"x":0.5,"y":0.5}}',
    )
    expect(ctx?.layer).toEqual({ name: 'clip_03.mp4', duration: 4, fps: 23.976 })
    expect(ctx?.anchor).toEqual({ x: 0.5, y: 0.5 })
  })

  it('drops fields with the wrong shape instead of trusting them', () => {
    const ctx = parseHostContext('{"comp":{"name":"Main"},"layers":2,"anchor":{"x":"0.5"}}')
    expect(ctx).toEqual({ comp: null, layers: 2 })
  })

  it('reads how many layers have frames, including zero', () => {
    expect(parseHostContext('{"layers":2,"layersWithFrames":1}')?.layersWithFrames).toBe(1)
    expect(parseHostContext('{"layers":2,"layersWithFrames":0}')?.layersWithFrames).toBe(0)
    expect(parseHostContext('{"layers":2,"layersWithFrames":3}')?.layersWithFrames).toBeUndefined()
  })

  it('treats an answer without a layer count as unknown, not as an empty selection', () => {
    expect(parseHostContext('{}')).toBeNull()
    expect(parseHostContext('{"comp":null,"layers":"2"}')).toBeNull()
  })
})

describe('parseActionResult', () => {
  it('splits the result from the context that follows it', () => {
    const raw = JSON.stringify({ r: 'success', c: '{"comp":null,"layers":0}' })
    expect(parseActionResult(raw)).toEqual({ result: 'success', context: { comp: null, layers: 0 } })
  })

  it('keeps the context unknown when the host could not read it', () => {
    expect(parseActionResult(JSON.stringify({ r: 'success', c: '' }))).toEqual({ result: 'success', context: null })
  })

  it('survives a malformed answer', () => {
    expect(parseActionResult('')).toEqual({ result: '', context: null })
  })
})

describe('layer kinds', () => {
  it('reads a known kind and ignores an unknown one', () => {
    const base = '{"comp":null,"layers":1,"layer":{"name":"Null 3","duration":10,"kind":'
    expect(parseHostContext(base + '"null"}}')?.layer?.kind).toBe('null')
    expect(parseHostContext(base + '"hologram"}}')?.layer?.kind).toBeUndefined()
  })

  it('says which kinds have pixels to retime', () => {
    expect(hasPixels('footage')).toBe(true)
    expect(hasPixels('precomp')).toBe(true)
    expect(hasPixels(undefined)).toBe(true)
    expect(hasPixels('null')).toBe(false)
    expect(hasPixels('camera')).toBe(false)
  })
})

describe('retimedDuration', () => {
  it('doubles the length at 50%', () => {
    expect(retimedDuration(4, 50)).toBe(8)
  })

  it('has no answer for a speed of zero or less', () => {
    expect(retimedDuration(4, 0)).toBeNull()
    expect(retimedDuration(4, -10)).toBeNull()
  })
})

describe('formatting', () => {
  it('shows seconds with one decimal', () => {
    expect(formatSeconds(8)).toBe('8.0 s')
    expect(formatSeconds(13.333)).toBe('13.3 s')
  })

  it('keeps fractional frame rates readable', () => {
    expect(formatFps(23.976023976)).toBe('23.976')
    expect(formatFps(30)).toBe('30')
  })
})
