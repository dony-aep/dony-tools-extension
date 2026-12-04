import { useState, useCallback, useEffect } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { CircleCheck, Film, Layers, LoaderCircle, TriangleAlert } from 'lucide-react'
import { layerIcon } from '../../shell/layerIcon'
import { useApp } from '../../../context/AppContext'
import { useHostContext } from '../../../context/HostContext'
import { toEvalLiteral } from '../../../hooks/useCSInterface'
import { isNumeric, useNumericInput } from '../../../hooks/useNumericInput'
import { formatFps, formatSeconds, hasPixels, retimedDuration } from '../../../lib/hostContext'
import { Dropdown } from '../../ui/Dropdown'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { Section } from '../../ui/Section'
import { Toggle } from '../../ui/Toggle'
import { ValueField } from '../../ui/ValueField'
import { ContextLabel, Reason, ToolView } from '../../shell/ToolView'
import styles from './TwixtorTab.module.css'

interface TwixtorInfo {
  installed: boolean
  name: string
  variant: string
  compatible: boolean
  error?: string
}

const MOTION_VECTORS_OPTIONS = [
  { label: 'No Motion Vectors', shortLabel: 'No vectors', value: '1' },
  { label: 'Sloppy', value: '2' },
  { label: 'Medium', value: '3' },
  { label: 'High', value: '4' },
  { label: 'Best', value: '5' },
]

const IMAGE_PREP_OPTIONS = [
  { label: 'None', value: '1' },
  { label: 'Contrast / Edge Enhance', shortLabel: 'Contrast + edges', value: '2' },
]

const FRAME_INTERP_OPTIONS = [
  { label: 'Nearest', value: '1' },
  { label: 'Blend', value: '2' },
  { label: 'Motion Weighted Blend', shortLabel: 'Motion weighted', value: '3' },
]

const WARPING_OPTIONS = [
  { label: 'Inverse', value: '1' },
  { label: 'Inverse w/ Smart Blend', shortLabel: 'Inverse smart', value: '2' },
  { label: 'Forward', value: '3' },
  { label: 'Forward w/ Smart Blend', shortLabel: 'Forward smart', value: '4' },
]

const SPEED_PRESETS = ['10', '25', '50', '75']

/**
 * Detection survives leaving the tab.
 *
 * App.tsx unmounts the tool that is not shown, so coming back remounts this component.
 * Without this the effect below asked the host again every time. Module scope, not state:
 * the plugins After Effects has loaded do not change while it is running, and a panel
 * reload clears this along with everything else.
 */
let twixtorInfoCache: TwixtorInfo | null = null

export function TwixtorTab() {
  const [speed, setSpeed] = useState('50')
  const [frameRate, setFrameRate] = useState('30')
  const [motionVectors, setMotionVectors] = useState('5')
  const [imagePrep, setImagePrep] = useState('2')
  const [frameInterp, setFrameInterp] = useState('3')
  const [warping, setWarping] = useState('2')
  const [batchMode, setBatchMode] = useState(true)
  const [twixtorInfo, setTwixtorInfo] = useState<TwixtorInfo | null>(twixtorInfoCache)
  const { evalHostScript, notify } = useApp()
  const { context, act } = useHostContext()

  useEffect(() => {
    if (twixtorInfoCache) return
    let cancelled = false
    evalHostScript('getTwixtorInfo()').then((result) => {
      let info: TwixtorInfo
      try {
        info = JSON.parse(result) as TwixtorInfo
      } catch {
        info = { installed: false, name: '', variant: '', compatible: false }
      }
      // Cached even when the tab is gone: the next visit starts with the answer.
      twixtorInfoCache = info
      if (!cancelled) setTwixtorInfo(info)
    })
    return () => {
      cancelled = true
    }
  }, [evalHostScript])

  const handleNumericChange = useNumericInput()

  const layers = context ? context.layers : null
  const several = layers !== null && layers > 1
  const applyingBatch = several && batchMode
  const layersWithFrames = context?.layersWithFrames ?? layers
  const skipped = layers === null || layersWithFrames === null ? 0 : layers - layersWithFrames

  const handleApplyTwixtor = useCallback(async () => {
    if (!isNumeric(speed)) {
      notify('Speed needs a number. Reset to 50%.', 'warning')
      setSpeed('50')
      return
    }
    if (!isNumeric(frameRate)) {
      notify('Source rate needs a number. Reset to 30 fps.', 'warning')
      setFrameRate('30')
      return
    }
    const settings = toEvalLiteral({
      speed: parseFloat(speed),
      frameRate: parseFloat(frameRate),
      motionVectors: parseInt(motionVectors),
      imagePrep: parseInt(imagePrep),
      frameInterp: parseInt(frameInterp),
      warping: parseInt(warping),
      // Sent as is, never gated on the context the panel last read: that reading can be
      // stale, and the host applies the flag to the selection it actually finds.
      batch: batchMode,
    })
    await act(`precomposeAndApplyTwixtor(${settings})`)
  }, [speed, frameRate, motionVectors, imagePrep, frameInterp, warping, batchMode, act, notify])

  // ── What the header and the footer say ──
  const missing = twixtorInfo !== null && !twixtorInfo.installed
  const outdated = twixtorInfo !== null && twixtorInfo.installed && !twixtorInfo.compatible
  const layer = context?.layer
  // A null, an adjustment layer, a camera or a light has no frames to retime.
  const noPixels = layer !== undefined && !hasPixels(layer.kind)
  const incompatibleTarget = applyingBatch
    ? layersWithFrames === 0
      ? 'Twixtor needs a layer with frames. None are selected.'
      : ''
    : noPixels
      ? `Twixtor needs a layer with frames. ${layer?.name ?? 'This layer'} has none.`
      : ''
  const blocked = missing
    ? 'Needs Twixtor Pro.'
    : outdated
      ? 'Needs Twixtor Pro 5 or later.'
      : layers === 0
        ? context?.comp
          ? 'Select a layer in the timeline.'
          : 'Open a composition and select a layer.'
        : incompatibleTarget

  const applyLabel =
    layers === null || layers === 0 || !layer || (applyingBatch && layersWithFrames === 0)
      ? 'Apply Twixtor'
      : layers === 1
        ? `Apply to ${layer.name}`
        : applyingBatch
          ? layersWithFrames === 1
            ? 'Apply to 1 layer'
            : `Apply to ${layersWithFrames} layers`
          : 'Apply to the first layer'

  const applyReason = applyingBatch && skipped > 0
    ? `Skips ${skipped === 1 ? '1 selected layer' : `${skipped} selected layers`} without frames.`
    : applyingBatch
      ? 'Precomposes each layer first.'
      : 'Precomposes the layer first.'

  const contextLabel =
    layers === null ? undefined : layers === 0 || !layer ? (
      <ContextLabel>No layer selected</ContextLabel>
    ) : layers === 1 ? (
      <ContextLabel icon={layerIcon(layer.kind)}>
        {layer.name}
        {hasPixels(layer.kind) ? ` · ${formatSeconds(layer.duration)}` : ''}
      </ContextLabel>
    ) : (
      <ContextLabel icon={Layers}>{layers} layers</ContextLabel>
    )

  // The host keys Speed % and precomposes; it does not extend the layer. So this states how
  // long the whole clip needs at that speed, and that the layer itself keeps its length.
  const speedValue = parseFloat(speed)
  let derived: string | null = null
  if (layer && hasPixels(layer.kind) && (layers === 1 || (several && !batchMode))) {
    const after = retimedDuration(layer.duration, speedValue)
    if (after !== null) {
      derived = `${formatSeconds(after)} at ${speed}% · layer stays ${formatSeconds(layer.duration)}`
    }
  } else if (applyingBatch && layersWithFrames !== 0 && speedValue > 0) {
    derived = `At ${speed}% each clip runs ${(Math.round((100 / speedValue) * 10) / 10).toFixed(1)}× longer. The layers keep their length.`
  } else if (layers === 0) {
    derived = 'Select a layer to see how long it runs at this speed.'
  }

  const layerFps = layer?.fps
  const canMatchRate = layerFps !== undefined && Math.abs(layerFps - parseFloat(frameRate)) > 0.001

  return (
    <ToolView
      title="Twixtor"
      context={contextLabel}
      footer={
        <>
          {several && (
            <Toggle label="Apply to all selected layers with frames" isSelected={batchMode} onChange={setBatchMode} />
          )}
          <Button
            variant="key"
            block
            onPress={handleApplyTwixtor}
            isDisabled={blocked !== ''}
            aria-describedby="twixtor-reason"
          >
            <span className={styles.ellipsis}>{applyLabel}</span>
          </Button>
          <Reason id="twixtor-reason" blocking={blocked !== ''}>
            {blocked || applyReason}
          </Reason>
        </>
      }
    >
      {(missing || outdated) && (
        <div className={styles.banner} role="status">
          <Icon icon={TriangleAlert} size={16} />
          <div>
            <p className={styles.bannerTitle}>
              {missing ? 'Twixtor Pro isn’t installed' : `${twixtorInfo?.name || 'Twixtor'} is too old`}
            </p>
            <p className={styles.bannerText}>
              {missing
                ? 'Install it from RE:Vision Effects, then restart After Effects.'
                : 'The panel needs version 5 or later.'}
            </p>
          </div>
        </div>
      )}

      <Section title="Timing">
        <div className={styles.valueRow}>
          <ValueField
            id="speedInput"
            label="Speed"
            value={speed}
            min={1}
            onChange={(v) => handleNumericChange(v, setSpeed, '50')}
            unit="%"
          />
          <ValueField
            id="fpsInput"
            label="Source rate"
            value={frameRate}
            min={1}
            onChange={(v) => handleNumericChange(v, setFrameRate, '30')}
            unit="fps"
          />
        </div>
        <div className={styles.segment} role="group" aria-label="Speed presets">
          {SPEED_PRESETS.map((preset) => (
            <AriaButton
              key={preset}
              className={styles.segmentItem}
              aria-pressed={parseFloat(speed) === parseFloat(preset)}
              onPress={() => setSpeed(preset)}
            >
              {preset}%
            </AriaButton>
          ))}
        </div>
        {derived && <p className={styles.hint}>{derived}</p>}
        {canMatchRate && layerFps !== undefined && (
          <AriaButton className={styles.link} onPress={() => setFrameRate(formatFps(layerFps))}>
            <Icon icon={Film} size={13} />
            Use the layer’s rate ({formatFps(layerFps)} fps)
          </AriaButton>
        )}
      </Section>

      <Section title="Quality" id="twixtor-quality">
        <div className={styles.settings}>
          <Dropdown label="Motion vectors" inlineLabel options={MOTION_VECTORS_OPTIONS} value={motionVectors} onChange={setMotionVectors} />
          <Dropdown label="Image prep" inlineLabel options={IMAGE_PREP_OPTIONS} value={imagePrep} onChange={setImagePrep} />
          <Dropdown label="Frame interp" inlineLabel options={FRAME_INTERP_OPTIONS} value={frameInterp} onChange={setFrameInterp} />
          <Dropdown label="Warping" inlineLabel options={WARPING_OPTIONS} value={warping} onChange={setWarping} />
        </div>
      </Section>

      {twixtorInfo === null ? (
        <p className={styles.meta} role="status">
          <Icon icon={LoaderCircle} size={13} className={styles.spin} />
          Detecting Twixtor…
        </p>
      ) : twixtorInfo.installed && twixtorInfo.compatible ? (
        <p className={styles.meta} role="status">
          <Icon icon={CircleCheck} size={13} />
          {twixtorInfo.name} · compatible
        </p>
      ) : null}
    </ToolView>
  )
}
