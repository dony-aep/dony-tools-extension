---
paths:
  - "src/**/*.tsx"
---

# Icons

Icons are Lucide SVGs from `lucide-react`. Import the component and pass it to
`<Icon icon={…}>` (`src/components/ui/Icon`), which draws it at `strokeWidth` 1.75 and hides
it from assistive technology.

Why SVG components and not an icon font: the old Material Symbols subset needed a glyph list
kept in sync and a script to regenerate the font, and a missing glyph raised no error, it
rendered as its ligature name in plain text. An imported component either exists or fails
the build, and the bundler keeps only the icons that are imported.

- An icon is decorative. A control whose only content is an icon needs an `aria-label`.
- Import by the canonical name (`CircleAlert`, `TriangleAlert`, `Trash2`). Lucide keeps
  aliases, but the canonical names are the ones in its search.
