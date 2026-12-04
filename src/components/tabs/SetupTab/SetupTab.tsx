import { useCallback, useState } from 'react'
import { Button as AriaButton, Label, Radio, RadioGroup } from 'react-aria-components'
import { ChevronRight, Film, Folder, FolderOpen, SlidersHorizontal } from 'lucide-react'
import { useApp } from '../../../context/AppContext'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { Section } from '../../ui/Section'
import { Reason, ToolView } from '../../shell/ToolView'
import { CustomSetupView } from '../../setup/CustomSetupView'
import styles from './SetupTab.module.css'

// Mirrors createDefaultSetup() in public/jsx/hostscript.jsx: five folders, and three
// 1-minute comps at 30 fps inside Main Comps.
const RATIOS: { ratio: string; width: number; height: number }[] = [
  { ratio: '16:9', width: 1920, height: 1080 },
  { ratio: '1:1', width: 1080, height: 1080 },
  { ratio: '4:3', width: 1440, height: 1080 },
]
const FOLDERS = ['Comps', 'Main Comps', 'Materials', 'Clips', 'Episodes']
/** Height of the drawn frames; widths follow each ratio. */
const SHAPE_PX = 36

/** The custom view survives a trip to another tool, like the rest of the setup state. */
let viewCache: 'quick' | 'custom' = 'quick'

export function SetupTab() {
  const [ratio, setRatio] = useState('16:9')
  const [view, setView] = useState(viewCache)
  const { evalHostScript } = useApp()

  const openView = (next: 'quick' | 'custom') => {
    viewCache = next
    setView(next)
  }

  const handleCreate = useCallback(() => {
    evalHostScript(`createDefaultSetup("${ratio}")`)
  }, [evalHostScript, ratio])

  if (view === 'custom') return <CustomSetupView onBack={() => openView('quick')} />

  const chosen = RATIOS.find((r) => r.ratio === ratio) ?? RATIOS[0]

  return (
    <ToolView
      title="Setup"
      footer={
        <>
          <Button variant="key" block onPress={handleCreate}>
            Create {ratio} project
          </Button>
          <Reason>Folders that already exist are reused.</Reason>
        </>
      }
    >
      <Section title="Quick setup">
        <RadioGroup
          className={styles.ratios}
          value={ratio}
          onChange={setRatio}
          orientation="horizontal"
          aria-label="Aspect ratio"
        >
          <Label className={styles.srOnly}>Aspect ratio</Label>
          {RATIOS.map((r) => (
            <Radio key={r.ratio} value={r.ratio} className={styles.ratio} aria-label={`${r.ratio}, ${r.width}×${r.height}`}>
              <span className={styles.shape} aria-hidden="true">
                <span style={{ width: Math.round((SHAPE_PX * r.width) / r.height), height: SHAPE_PX }} />
              </span>
              <span className={styles.ratioName}>{r.ratio}</span>
              <span className={styles.ratioSpec}>
                {r.width}×{r.height}
              </span>
            </Radio>
          ))}
        </RadioGroup>
      </Section>

      <Section title="Creates">
        <ul className={styles.tree}>
          {FOLDERS.map((folder) => (
            <li key={folder}>
              <div className={styles.treeRow}>
                <Icon icon={folder === 'Main Comps' ? FolderOpen : Folder} size={14} />
                <span>{folder}</span>
              </div>
              {folder === 'Main Comps' && (
                <div className={`${styles.treeRow} ${styles.treeChild}`}>
                  <Icon icon={Film} size={13} />
                  <span>
                    Comp 1, Comp 2, Comp 3 · {chosen.width}×{chosen.height} · 30 fps · 1:00
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Your own">
        <AriaButton className={styles.rowLink} onPress={() => openView('custom')}>
          <Icon icon={SlidersHorizontal} size={16} />
          <span className={styles.rowLinkText}>
            <span className={styles.rowLinkTitle}>Custom setup</span>
            <span className={styles.rowLinkSub}>Size, comps, folders and saved presets</span>
          </span>
          <Icon icon={ChevronRight} size={16} />
        </AriaButton>
      </Section>
    </ToolView>
  )
}
