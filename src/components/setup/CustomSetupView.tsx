import { useCallback, useState } from 'react'
import {
  Button as AriaButton,
  Dialog,
  DialogTrigger,
  Input,
  Popover,
  TextField,
} from 'react-aria-components'
import { ArrowLeft, ArrowLeftRight, FolderOpen, Minus, Plus, RefreshCw, RotateCcw, Save, Trash2, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { toEvalLiteral } from '../../hooks/useCSInterface'
import { usePresets } from '../../hooks/usePresets'
import { useSetupForm } from '../../hooks/useSetupForm'
import { buildSettings, folderChoices } from '../../lib/setup'
import { FPS_PRESETS, RESOLUTION_PRESETS } from '../../lib/presets'
import { Button } from '../ui/Button'
import { useConfirm } from '../ui/ConfirmDialog/useConfirm'
import { Dropdown } from '../ui/Dropdown'
import { Icon } from '../ui/Icon'
import { Section } from '../ui/Section'
import { ValueField } from '../ui/ValueField'
import { Reason, ToolView } from '../shell/ToolView'
import styles from './CustomSetupView.module.css'

const NO_PRESET = ''
/** The preset the form came from, kept with the form's draft across tool changes. */
let presetCache = NO_PRESET

const resolutionOptions = RESOLUTION_PRESETS.map((r) => ({ label: r, value: r }))
const fpsOptions = FPS_PRESETS.map((f) => ({ label: f, value: f }))

interface CustomSetupViewProps {
  onBack: () => void
}

/**
 * The custom setup, as a view of the panel rather than a modal over it: a modal inside a
 * docked panel left a narrow sheet with its own header and footer on top of the panel's.
 */
export function CustomSetupView({ onBack }: CustomSetupViewProps) {
  const { evalHostScript, notify } = useApp()
  const { confirm, dialog: confirmDialog } = useConfirm()
  const presets = usePresets()
  const setup = useSetupForm()
  const { form, comps } = setup

  const [selectedPreset, setSelectedPresetState] = useState(presetCache)
  const setSelectedPreset = useCallback((name: string) => {
    presetCache = name
    setSelectedPresetState(name)
  }, [])
  const [presetName, setPresetName] = useState('My Preset')
  const [durationText, setDurationText] = useState<string | null>(null)

  // ── Presets ──
  const handlePickPreset = useCallback(
    async (name: string) => {
      setSelectedPreset(name)
      const stored = await presets.get(name)
      if (!stored) {
        notify(`"${name}" is no longer in the presets file.`, 'error')
        return
      }
      setup.loadFromPreset(stored)
      setPresetName(name)
      setDurationText(null)
      notify(`Loaded "${name}".`, 'success')
    },
    [presets, setup, notify],
  )

  const handleDeletePreset = useCallback(async () => {
    if (!selectedPreset) return
    const confirmed = await confirm(`Delete the preset "${selectedPreset}"?`, 'Delete')
    if (!confirmed) return
    if (await presets.remove(selectedPreset)) {
      notify(`Deleted "${selectedPreset}".`, 'success')
      setSelectedPreset(NO_PRESET)
    }
  }, [selectedPreset, presets, confirm, notify])

  const handleRefreshPresets = useCallback(async () => {
    setSelectedPreset(NO_PRESET)
    await presets.reload()
  }, [presets])

  const handleSavePreset = useCallback(
    async (close: () => void) => {
      const name = presetName.trim()
      if (!name) {
        notify('Name the preset before saving it.', 'warning')
        return
      }
      if (presets.presets[name]) {
        close()
        const confirmed = await confirm(`A preset named "${name}" exists. Overwrite it?`, 'Overwrite')
        if (!confirmed) return
      }
      if (await presets.save(name, buildSettings(form, comps))) {
        notify(`Saved "${name}".`, 'success')
        setSelectedPreset(name)
        close()
      }
    },
    [presetName, presets, confirm, form, comps, notify],
  )

  // ── Create ──
  const handleCreate = useCallback(async () => {
    await evalHostScript(`createCustomSetup(${toEvalLiteral(buildSettings(form, comps))})`)
  }, [form, comps, evalHostScript])

  // The duration field holds what is typed until it parses; on blur a bad value goes back
  // to the last good one.
  const commitDuration = () => {
    if (durationText !== null && !setup.setDuration(durationText)) {
      notify(`"${durationText}" is not a duration. Use h:mm:ss.`, 'warning')
    }
    setDurationText(null)
  }

  const folderOptions = [
    { label: 'No folder', value: '' },
    // Each name once: the dropdown keys its options by value, and a repeated key breaks it.
    ...folderChoices(form.folders).map((f) => ({ label: f, value: f })),
  ]

  return (
    <ToolView
      title="Custom setup"
      leading={
        <Button variant="quiet" iconOnly className={styles.headerIcon} onPress={onBack} aria-label="Back to Setup">
          <Icon icon={ArrowLeft} size={16} />
        </Button>
      }
      trailing={
        <Button
          variant="quiet"
          iconOnly
          className={`${styles.headerIcon} ${styles.pushRight}`}
          onPress={() => {
            setup.reset()
            setSelectedPreset(NO_PRESET)
            setDurationText(null)
          }}
          aria-label="Reset the form to its defaults"
        >
          <Icon icon={RotateCcw} size={14} />
        </Button>
      }
      footer={
        <>
          <div className={styles.footerRow}>
            <Button variant="key" className={styles.grow} onPress={handleCreate}>
              Create setup
            </Button>
            <DialogTrigger>
              <Button iconOnly aria-label="Save these settings as a preset">
                <Icon icon={Save} size={15} />
              </Button>
              <Popover className={styles.popover} placement="top end" offset={8}>
                <Dialog className={styles.saveDialog} aria-label="Save preset">
                  {({ close }) => (
                    <form
                      className={styles.saveForm}
                      onSubmit={(e) => {
                        e.preventDefault()
                        handleSavePreset(close)
                      }}
                    >
                      <TextField
                        className={styles.textField}
                        value={presetName}
                        onChange={setPresetName}
                        aria-label="Preset name"
                        autoFocus
                      >
                        <Input className={styles.textInput} autoComplete="off" />
                      </TextField>
                      <Button variant="key" type="submit">
                        Save preset
                      </Button>
                    </form>
                  )}
                </Dialog>
              </Popover>
            </DialogTrigger>
          </div>
          <Reason>
            {form.width}×{form.height} · {form.fps} fps · {setup.duration} · {comps.length}{' '}
            {comps.length === 1 ? 'comp' : 'comps'}
          </Reason>
        </>
      }
    >
      <Section
        title="Preset"
        action={
          <Button
            variant="quiet"
            iconOnly
            className={styles.headerIcon}
            onPress={handleRefreshPresets}
            aria-label="Read the presets file again"
          >
            <Icon icon={RefreshCw} size={14} />
          </Button>
        }
      >
        <div className={styles.row}>
          <Dropdown
            options={presets.names.map((name) => ({ label: name, value: name }))}
            value={selectedPreset}
            placeholder={presets.names.length ? 'No preset' : 'No saved presets'}
            searchPlaceholder="Search presets"
            showSearch
            onChange={handlePickPreset}
            aria-label="Saved preset"
          />
          <Button
            iconOnly
            onPress={handleDeletePreset}
            isDisabled={!selectedPreset}
            aria-label={selectedPreset ? `Delete the preset ${selectedPreset}` : 'Delete the selected preset'}
          >
            <Icon icon={Trash2} size={15} />
          </Button>
        </div>
        <p className={styles.hint}>Picking a preset loads it.</p>
        <AriaButton className={styles.link} onPress={() => evalHostScript('showPresetsLocation()')}>
          <Icon icon={FolderOpen} size={13} />
          Show the presets file
        </AriaButton>
      </Section>

      <Section title="Size">
        <div className={styles.size}>
          <ValueField label="Width" value={form.width} min={1} onChange={(v) => setup.setField('width', v)} unit="px" />
          <AriaButton className={styles.swap} onPress={setup.swapSize} aria-label="Swap width and height">
            <Icon icon={ArrowLeftRight} size={15} />
          </AriaButton>
          <ValueField label="Height" value={form.height} min={1} onChange={(v) => setup.setField('height', v)} unit="px" />
        </div>
        <div className={styles.below}>
          <Dropdown
            options={resolutionOptions}
            value={setup.resolutionDisplay}
            placeholder="Custom size"
            searchPlaceholder="Search resolutions"
            showSearch
            onChange={setup.applyResolutionPreset}
            aria-label="Resolution preset"
          />
        </div>
      </Section>

      <Section title="Time">
        <div className={styles.fields}>
          <ValueField label="Frame rate" value={form.fps} min={1} onChange={(v) => setup.setField('fps', v)} unit="fps" />
          <ValueField
            label="Duration"
            text
            value={durationText ?? setup.duration}
            onChange={setDurationText}
            onBlur={commitDuration}
            unit="h:mm:ss"
          />
        </div>
        <div className={styles.below}>
          <Dropdown
            options={fpsOptions}
            value={setup.fpsDisplay}
            placeholder="Custom frame rate"
            searchPlaceholder="Search frame rates"
            showSearch
            onChange={setup.applyFpsPreset}
            aria-label="Frame rate preset"
          />
        </div>
      </Section>

      <Section
        title="Compositions"
        action={
          <div className={styles.stepper}>
            <Button
              iconOnly
              className={styles.stepButton}
              onPress={() => setup.setCompCount(comps.length - 1)}
              isDisabled={comps.length <= 1}
              aria-label="One composition less"
            >
              <Icon icon={Minus} size={14} />
            </Button>
            <output className={styles.count} aria-live="polite" aria-label="Compositions">
              {comps.length}
            </output>
            <Button
              iconOnly
              className={styles.stepButton}
              onPress={() => setup.setCompCount(comps.length + 1)}
              aria-label="One composition more"
            >
              <Icon icon={Plus} size={14} />
            </Button>
          </div>
        }
      >
        <div className={styles.list}>
          {comps.map((entry, index) => (
            <div key={index} className={styles.compRow}>
              <TextField
                className={styles.textField}
                value={entry.name}
                onChange={(value) => setup.setCompField(index, 'name', value)}
                aria-label={`Composition ${index + 1} name`}
              >
                <Input className={styles.textInput} autoComplete="off" />
              </TextField>
              <div className={styles.compFolder}>
                <Dropdown
                  options={folderOptions}
                  value={entry.folder}
                  placeholder="No folder"
                  onChange={(value) => setup.setCompField(index, 'folder', value)}
                  aria-label={`Folder for composition ${index + 1}`}
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Project folders">
        <div className={styles.list}>
          {form.folders.map((folder, index) => (
            <div key={index} className={styles.row}>
              <TextField
                className={styles.textField}
                value={folder}
                onChange={(value) => setup.renameFolder(index, value)}
                aria-label={`Folder ${index + 1}`}
              >
                <Input className={styles.textInput} autoComplete="off" />
              </TextField>
              <Button
                variant="quiet"
                iconOnly
                onPress={() => setup.removeFolder(index)}
                aria-label={`Remove folder ${folder}`}
              >
                <Icon icon={X} size={15} />
              </Button>
            </div>
          ))}
        </div>
        <AriaButton className={styles.link} onPress={setup.addFolder}>
          <Icon icon={Plus} size={13} />
          Add folder
        </AriaButton>
      </Section>

      {confirmDialog}
    </ToolView>
  )
}
