import { useState, useEffect, useCallback } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { Film, FolderOpen, ListPlus, RefreshCw } from 'lucide-react'
import { useApp } from '../../../context/AppContext'
import { useHostContext } from '../../../context/HostContext'
import { escapeForEval } from '../../../hooks/useCSInterface'
import { describeListChange } from '../../../lib/outputModules'
import { Dropdown } from '../../ui/Dropdown'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { Section } from '../../ui/Section'
import { Toggle } from '../../ui/Toggle'
import { ContextLabel, Reason, ToolView } from '../../shell/ToolView'
import styles from './RenderSettingsTab.module.css'

/** The host's list file starts with this placeholder entry; it is not a module. */
const HOST_PLACEHOLDER = 'Select Output Module...'
/** A per-viewer convenience, so browser storage is enough. Presets live in the host file. */
const LAST_MODULE_KEY = 'dony-tools.lastOutputModule'

function readLastModule(): string {
  try {
    return window.localStorage.getItem(LAST_MODULE_KEY) || ''
  } catch {
    return ''
  }
}

function writeLastModule(name: string) {
  try {
    window.localStorage.setItem(LAST_MODULE_KEY, name)
  } catch {
    /* Storage blocked: the panel just won't remember. */
  }
}

function parseModules(raw: string): string[] {
  try {
    const list = JSON.parse(raw) as unknown
    if (!Array.isArray(list)) return []
    return list.filter((m): m is string => typeof m === 'string' && m !== HOST_PLACEHOLDER)
  } catch {
    return []
  }
}

export function RenderSettingsTab() {
  const [outputModules, setOutputModules] = useState<string[]>([])
  const [selectedModule, setSelectedModule] = useState('')
  const [autoRender, setAutoRender] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const { evalHostScript, notify } = useApp()
  const { context, act } = useHostContext()

  const applyList = useCallback((modules: string[]) => {
    setOutputModules(modules)
    setSelectedModule((current) => {
      const wanted = current || readLastModule()
      return modules.indexOf(wanted) !== -1 ? wanted : ''
    })
  }, [])

  useEffect(() => {
    evalHostScript('loadOutputModules()').then((result) => {
      if (result) applyList(parseModules(result))
    })
  }, [evalHostScript, applyList])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    const result = await evalHostScript('getOutputModules()')
    const next = parseModules(result)
    setIsRefreshing(false)
    // The host already reported its own failure; an empty answer has nothing to compare.
    if (next.length === 0) return
    applyList(next)
    const change = describeListChange(outputModules, next)
    const lost = selectedModule !== '' && next.indexOf(selectedModule) === -1
    notify(lost ? `${change} "${selectedModule}" is gone, pick another module.` : change, lost ? 'warning' : 'success')
  }, [evalHostScript, applyList, notify, outputModules, selectedModule])

  const handleSelect = useCallback((value: string) => {
    setSelectedModule(value)
    writeLastModule(value)
  }, [])

  const handleAddToRenderQueue = useCallback(async () => {
    await act(`addToRenderQueue("${escapeForEval(selectedModule)}", ${autoRender})`)
  }, [selectedModule, autoRender, act])

  const handleShowLocation = useCallback(() => {
    evalHostScript('showSettingsLocation()')
  }, [evalHostScript])

  const comp = context ? context.comp : undefined
  const noComp = context !== null && comp === null
  const noList = outputModules.length === 0
  const blocked = noList
    ? 'Reload the module list first.'
    : !selectedModule
      ? 'Pick an output module.'
      : noComp
        ? 'Open a composition first.'
        : ''

  const moduleOptions = outputModules.map((m) => ({ label: m, value: m }))

  return (
    <ToolView
      title="Render"
      context={
        comp ? (
          <ContextLabel icon={Film}>
            {comp.name} · {comp.width}×{comp.height}
          </ContextLabel>
        ) : noComp ? (
          <ContextLabel>No composition open</ContextLabel>
        ) : undefined
      }
      footer={
        <>
          <Button
            variant="key"
            block
            onPress={handleAddToRenderQueue}
            isDisabled={blocked !== ''}
            aria-describedby="render-reason"
          >
            <Icon icon={ListPlus} size={15} />
            <span className={styles.ellipsis}>{comp ? `Queue ${comp.name}` : 'Add to render queue'}</span>
          </Button>
          <Reason id="render-reason" blocking={blocked !== ''}>
            {blocked || selectedModule}
          </Reason>
        </>
      }
    >
      <Section
        title="Output module"
        id="render-module-label"
        action={
          <Button
            variant="quiet"
            iconOnly
            className={styles.smallIcon}
            onPress={handleRefresh}
            isDisabled={isRefreshing}
            aria-label="Reload output modules from After Effects"
          >
            <Icon icon={RefreshCw} size={14} className={isRefreshing ? styles.rotating : undefined} />
          </Button>
        }
      >
        <Dropdown
          options={moduleOptions}
          value={selectedModule}
          placeholder={noList ? 'No modules loaded' : 'Pick a module'}
          searchPlaceholder="Search modules"
          showSearch
          onChange={handleSelect}
          id="outputModule-dropdown"
          aria-label="Output module template"
        />
        <p className={styles.hint}>
          {noList
            ? 'Reload to read your output module templates from After Effects.'
            : 'The panel remembers the last module you picked.'}
        </p>
      </Section>

      <Section title="After queueing">
        <Toggle label="Start rendering right away" isSelected={autoRender} onChange={setAutoRender} />
      </Section>

      <Section title="Module list">
        <AriaButton className={styles.link} onPress={handleShowLocation}>
          <Icon icon={FolderOpen} size={13} />
          Show the saved module list
        </AriaButton>
      </Section>
    </ToolView>
  )
}
