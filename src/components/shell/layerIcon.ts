import {
  Film,
  Lightbulb,
  Shapes,
  SlidersHorizontal,
  Square,
  SquareDashed,
  SquareStack,
  Type,
  Video,
  type LucideIcon,
} from 'lucide-react'
import type { LayerKind } from '../../lib/hostContext'

const ICON: Record<LayerKind, LucideIcon> = {
  footage: Film,
  precomp: SquareStack,
  solid: Square,
  null: SquareDashed,
  adjustment: SlidersHorizontal,
  text: Type,
  shape: Shapes,
  camera: Video,
  light: Lightbulb,
}

/** The icon the header shows next to a layer's name, by what the layer is. */
export function layerIcon(kind: LayerKind | undefined): LucideIcon {
  return kind ? ICON[kind] : Film
}
