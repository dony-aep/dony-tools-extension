/** What a reload changed, in words: the count, or what was added and removed. */
export function describeListChange(before: string[], after: string[]): string {
  const added = after.filter((m) => before.indexOf(m) === -1).length
  const removed = before.filter((m) => after.indexOf(m) === -1).length
  if (before.length === 0) return `Loaded ${after.length} output modules.`
  if (added === 0 && removed === 0) return `No changes: ${after.length} output modules.`
  const parts: string[] = []
  if (added) parts.push(`${added} new`)
  if (removed) parts.push(`${removed} removed`)
  return `Module list updated: ${parts.join(', ')}.`
}
