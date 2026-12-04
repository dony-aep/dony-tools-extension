import { Tab, TabList } from 'react-aria-components'
import type { LucideIcon } from 'lucide-react'
import type { UpdateInfo } from '../../hooks/useUpdateChecker'
import { Icon } from '../ui/Icon'
import { AboutButton } from './AboutButton'
import styles from './Dock.module.css'

export interface DockItem<Id extends string> {
  id: Id
  label: string
  /** Shorter name for the dock, when the tool's title is long. */
  short?: string
  icon: LucideIcon
}

interface DockProps<Id extends string> {
  items: DockItem<Id>[]
  update: UpdateInfo
}

/**
 * The tool switcher, floating over the bottom margin of the footer. Must sit inside
 * react-aria's <Tabs>, which owns the selection and the arrow-key navigation.
 */
export function Dock<Id extends string>({ items, update }: DockProps<Id>) {
  return (
    <nav className={styles.dock} aria-label="Tools">
      <TabList className={styles.list} aria-label="Tools">
        {items.map((item, i) => (
          <Tab key={item.id} id={item.id} className={styles.item} aria-label={item.label}>
            <Icon icon={item.icon} size={17} />
            <span className={styles.label} aria-hidden="true">
              {item.short ?? item.label}
            </span>
            <span className={styles.tip} aria-hidden="true">
              {item.label}
              <kbd className={styles.kbd}>{i + 1}</kbd>
            </span>
          </Tab>
        ))}
      </TabList>
      <span className={styles.sep} aria-hidden="true" />
      <AboutButton update={update} />
    </nav>
  )
}
