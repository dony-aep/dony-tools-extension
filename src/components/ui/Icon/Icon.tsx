import type { LucideIcon } from 'lucide-react'

interface IconProps {
  icon: LucideIcon
  /** Side in px. */
  size?: number
  className?: string
}

/**
 * Lucide glyph. Always decorative: the interactive parent carries the accessible name, so
 * the glyph is hidden from assistive technology.
 */
export function Icon({ icon: Glyph, size = 18, className }: IconProps) {
  return (
    <Glyph
      aria-hidden="true"
      focusable="false"
      size={size}
      strokeWidth={1.75}
      className={className}
      style={{ flexShrink: 0, display: 'block' }}
    />
  )
}
