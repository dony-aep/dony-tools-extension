import { describe, it, expect } from 'vitest'
import { describeListChange } from './outputModules'

describe('describeListChange', () => {
  it('counts the modules on the first load', () => {
    expect(describeListChange([], ['A', 'B'])).toBe('Loaded 2 output modules.')
  })

  it('says nothing changed when the list is the same', () => {
    expect(describeListChange(['A', 'B'], ['B', 'A'])).toBe('No changes: 2 output modules.')
  })

  it('names what was added and removed', () => {
    expect(describeListChange(['A', 'B'], ['A', 'C', 'D'])).toBe('Module list updated: 2 new, 1 removed.')
    expect(describeListChange(['A', 'B'], ['A'])).toBe('Module list updated: 1 removed.')
  })
})
