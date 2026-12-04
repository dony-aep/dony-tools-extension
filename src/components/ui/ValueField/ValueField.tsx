import { useRef, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react'
import { Input, Label, TextField } from 'react-aria-components'
import styles from './ValueField.module.css'

interface ValueFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  /** Fixed suffix shown inside the field, e.g. "%" or "fps" or "px". */
  unit?: string
  id?: string
  /** Lowest value the drag and the arrow keys reach. Typing is not clamped. */
  min?: number
  /** Free text (a duration, a name): no dragging and no arrow steps. */
  text?: boolean
  /** Called when the field loses focus, for formats that are normalised on blur. */
  onBlur?: () => void
  'aria-describedby'?: string
}

/** Pixels of drag per unit, as in the timeline's hot text. */
const PX_PER_STEP = 2
const DRAG_THRESHOLD_PX = 2

const round = (n: number) => Math.round(n * 1000) / 1000

/**
 * Numeric field: eyebrow label inside the frame, value set large and tabular, unit pinned
 * to the right edge.
 *
 * The label drags the value like After Effects' hot text, and the arrow keys step it by 1
 * (10 with Shift). The drag listens to mouse events, not Pointer Events: CEP 11 on macOS
 * fires none, and the pointer fallback only covers react-aria's own press handlers.
 */
export function ValueField({
  label,
  value,
  onChange,
  unit,
  id,
  min,
  text = false,
  onBlur,
  'aria-describedby': describedBy,
}: ValueFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const clamp = (n: number) => (min !== undefined && n < min ? min : n)

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (text || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
    const current = parseFloat(value)
    if (isNaN(current)) return
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    onChange(String(clamp(round(current + (e.key === 'ArrowUp' ? step : -step)))))
  }

  const handleLabelMouseDown = (e: ReactMouseEvent) => {
    if (text || e.button !== 0) return
    const start = parseFloat(value)
    if (isNaN(start)) return
    e.preventDefault()
    const startX = e.clientX
    let moved = false

    const onMove = (ev: MouseEvent) => {
      // A release outside the panel may never reach it: no button held means the drag
      // is over, whatever events were lost.
      if ((ev.buttons & 1) === 0) {
        end(false)
        return
      }
      const dx = ev.clientX - startX
      if (!moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return
      moved = true
      const steps = Math.round(dx / PX_PER_STEP) * (ev.shiftKey ? 10 : 1)
      onChange(String(clamp(round(start + steps))))
    }
    const end = (asClick: boolean) => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('blur', onWindowBlur)
      document.body.classList.remove(styles.scrubbing)
      // A click without a drag still does what clicking a label does.
      if (asClick && !moved && inputRef.current) {
        inputRef.current.focus()
        inputRef.current.select()
      }
    }
    const onUp = () => end(true)
    const onWindowBlur = () => end(false)
    document.body.classList.add(styles.scrubbing)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('blur', onWindowBlur)
  }

  return (
    <TextField value={value} onChange={onChange} onBlur={onBlur} className={styles.field}>
      <Label
        className={text ? styles.label : `${styles.label} ${styles.scrub}`}
        onMouseDown={handleLabelMouseDown}
      >
        {label}
      </Label>
      <div className={styles.row}>
        <Input
          ref={inputRef}
          id={id}
          className={styles.input}
          inputMode={text ? 'text' : 'decimal'}
          autoComplete="off"
          onKeyDown={handleKeyDown}
          aria-describedby={describedBy}
        />
        {unit && <span className={styles.unit}>{unit}</span>}
      </div>
    </TextField>
  )
}
