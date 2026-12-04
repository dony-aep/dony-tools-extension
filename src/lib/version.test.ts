import { describe, it, expect } from 'vitest'
import { isNewer } from './version'

describe('isNewer', () => {
  it('reads a GitHub tag against the bare package version', () => {
    expect(isNewer('4.1.1', 'v4.2.0')).toBe(true)
    expect(isNewer('4.1.1', 'v4.1.1')).toBe(false)
  })

  it('compares each part as a number, not as text', () => {
    expect(isNewer('4.9.0', 'v4.10.0')).toBe(true)
    expect(isNewer('4.10.0', 'v4.9.0')).toBe(false)
  })

  it('lets the major and minor decide before the patch', () => {
    expect(isNewer('4.1.9', 'v5.0.0')).toBe(true)
    expect(isNewer('4.2.0', 'v4.1.9')).toBe(false)
    expect(isNewer('4.1.1', 'v4.1.2')).toBe(true)
  })

  it('treats a missing part as zero', () => {
    expect(isNewer('4.2', 'v4.2.0')).toBe(false)
    expect(isNewer('4.2.0', 'v4.2.1')).toBe(true)
  })

  // A tag that is not vX.Y.Z must never announce an update to every installed copy.
  it('shows no update for a tag it cannot read', () => {
    expect(isNewer('4.1.1', 'release-4.2.0')).toBe(false)
    expect(isNewer('4.1.1', '')).toBe(false)
  })
})
