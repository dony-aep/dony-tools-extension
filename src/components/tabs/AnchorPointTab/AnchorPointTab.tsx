import { useState, useCallback, useRef, type MouseEvent } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { Crosshair, Layers, RotateCcw } from 'lucide-react'
import { layerIcon } from '../../shell/layerIcon'
import { useApp } from '../../../context/AppContext'
import { useHostContext } from '../../../context/HostContext'
import { toEvalLiteral } from '../../../hooks/useCSInterface'
import { isNumeric, useNumericInput } from '../../../hooks/useNumericInput'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { Section } from '../../ui/Section'
import { ValueField } from '../../ui/ValueField'
import { ContextLabel, Reason, ToolView } from '../../shell/ToolView'
import styles from './AnchorPointTab.module.css'

/** The nine handles After Effects draws on a layer, in reading order. */
const HANDLES: { position: string; x: number; y: number; label: string }[] = [
  { position: 'topLeft', x: 0, y: 0, label: 'top left' },
  { position: 'top', x: 50, y: 0, label: 'top' },
  { position: 'topRight', x: 100, y: 0, label: 'top right' },
  { position: 'left', x: 0, y: 50, label: 'left' },
  { position: 'center', x: 50, y: 50, label: 'center' },
  { position: 'right', x: 100, y: 50, label: 'right' },
  { position: 'bottomLeft', x: 0, y: 100, label: 'bottom left' },
  { position: 'bottom', x: 50, y: 100, label: 'bottom' },
  { position: 'bottomRight', x: 100, y: 100, label: 'bottom right' },
]

/**
 * The box keeps one shape whatever is selected. Drawing it at the layer's proportions made
 * the section change height with every selection and pushed the offset fields around.
 */
const BOX_ASPECT = 16 / 9

export function AnchorPointTab() {
  const [offsetX, setOffsetX] = useState('0')
  const [offsetY, setOffsetY] = useState('0')
  const [focused, setFocused] = useState(4)
  const [hovered, setHovered] = useState<number | null>(null)
  const handleRefs = useRef<(HTMLButtonElement | null)[]>([])
  const { notify } = useApp()
  const { context, act } = useHostContext()

  const handleNumericInput = useNumericInput()

  const layers = context ? context.layers : null
  // Unknown context never blocks: the host still answers with its own warning.
  const noSelection = layers === 0

  const handleAnchorClick = useCallback(
    async (position: string) => {
      if (!isNumeric(offsetX) || !isNumeric(offsetY)) {
        notify('Offsets need numbers. Both reset to 0.', 'warning')
        setOffsetX('0')
        setOffsetY('0')
        return
      }
      // Numbers, not the typed text: "0b10" passes isNumeric() in the browser and is a syntax
      // error in ExtendScript, which answers with a modal dialog.
      const call = `moveAnchorPoint(${toEvalLiteral(position)}, ${toEvalLiteral(Number(offsetX))}, ${toEvalLiteral(Number(offsetY))})`
      await act(call)
    },
    [offsetX, offsetY, act, notify],
  )

  const handleCenterAnchor = useCallback(async () => {
    await act('resetAnchorPoint()')
  }, [act])

  // One tab stop for the whole box, arrows move between handles (roving tab index).
  // react-aria stops propagation of keys handed to onKeyDown, so every other key is passed
  // on, or the 1 to 4 shortcuts would die while a handle has focus.
  const handleKeyDown = (
    e: { key: string; preventDefault: () => void; continuePropagation: () => void },
    index: number,
  ) => {
    let row = Math.floor(index / 3)
    let col = index % 3
    if (e.key === 'ArrowRight') col = Math.min(2, col + 1)
    else if (e.key === 'ArrowLeft') col = Math.max(0, col - 1)
    else if (e.key === 'ArrowDown') row = Math.min(2, row + 1)
    else if (e.key === 'ArrowUp') row = Math.max(0, row - 1)
    else {
      e.continuePropagation()
      return
    }
    e.preventDefault()
    const next = row * 3 + col
    setFocused(next)
    handleRefs.current[next]?.focus()
  }

  // Mouse events rather than react-aria's hover: CEP 11 on macOS sends no pointer events,
  // and the fallback only covers presses.
  const handleBoxHover = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest('[data-index]')
    const index = el ? Number(el.getAttribute('data-index')) : null
    if (index !== hovered) setHovered(index)
  }

  const anchor = layers === 1 ? context?.anchor : undefined
  const anchorVisible = anchor && anchor.x >= -0.05 && anchor.x <= 1.05 && anchor.y >= -0.05 && anchor.y <= 1.05

  const caption = noSelection
    ? 'Select layers to move their anchor point.'
    : hovered !== null
      ? `Move to ${HANDLES[hovered].label}`
      : layers !== null && layers > 1
        ? `Combined bounds of ${layers} layers`
        : context?.layer
          ? `Bounds of ${context.layer.name}`
          : 'Pick where the anchor point goes.'

  const contextLabel =
    layers === null ? undefined : layers === 0 || !context?.layer ? (
      <ContextLabel>No layer selected</ContextLabel>
    ) : layers === 1 ? (
      <ContextLabel icon={layerIcon(context.layer.kind)}>{context.layer.name}</ContextLabel>
    ) : (
      <ContextLabel icon={Layers}>{layers} layers</ContextLabel>
    )

  const hasOffset = offsetX !== '0' || offsetY !== '0'

  return (
    <ToolView
      title="Anchor point"
      context={contextLabel}
      footer={
        <>
          <Button block onPress={handleCenterAnchor} isDisabled={noSelection} aria-describedby="anchor-reason">
            <Icon icon={Crosshair} size={15} />
            Center anchor
          </Button>
          <Reason id="anchor-reason" blocking={noSelection}>
            {noSelection ? 'Select a layer in the timeline.' : 'Keeps each layer where it is on screen.'}
          </Reason>
        </>
      }
    >
      <Section title="Move anchor point">
        <div className={styles.stage}>
          <div
            className={`${styles.box}${noSelection ? ` ${styles.boxOff}` : ''}`}
            style={{ paddingBottom: `${100 / BOX_ASPECT}%` }}
            role="group"
            aria-label="Anchor positions"
            onMouseOver={handleBoxHover}
            onMouseLeave={() => setHovered(null)}
          >
            {HANDLES.map((handle, index) => (
              <AriaButton
                key={handle.position}
                ref={(el) => {
                  handleRefs.current[index] = el
                }}
                className={styles.handle}
                style={{ left: `${handle.x}%`, top: `${handle.y}%` }}
                excludeFromTabOrder={index !== focused}
                isDisabled={noSelection}
                aria-label={`Move anchor point to ${handle.label}`}
                onPress={() => handleAnchorClick(handle.position)}
                data-index={index}
                onFocus={() => setFocused(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
              />
            ))}
            {anchor && anchorVisible && (
              <span
                className={styles.mark}
                style={{ left: `${anchor.x * 100}%`, top: `${anchor.y * 100}%` }}
                aria-hidden="true"
              >
                <Icon icon={Crosshair} size={22} />
              </span>
            )}
          </div>
          <p className={styles.caption}>{caption}</p>
        </div>
      </Section>

      <Section
        title="Offset"
        action={
          hasOffset ? (
            <Button
              variant="quiet"
              iconOnly
              className={styles.smallIcon}
              onPress={() => {
                setOffsetX('0')
                setOffsetY('0')
              }}
              aria-label="Reset offset to 0"
            >
              <Icon icon={RotateCcw} size={14} />
            </Button>
          ) : undefined
        }
      >
        <div className={styles.offsets}>
          <ValueField label="X" value={offsetX} onChange={(value) => handleNumericInput(value, setOffsetX, '0')} unit="px" />
          <ValueField label="Y" value={offsetY} onChange={(value) => handleNumericInput(value, setOffsetY, '0')} unit="px" />
        </div>
        <p className={styles.hint}>Added to the point you pick. Positive X moves right, positive Y moves up.</p>
      </Section>
    </ToolView>
  )
}
