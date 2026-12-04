import { Switch } from 'react-aria-components'
import styles from './Toggle.module.css'

interface ToggleProps {
  label: string
  isSelected: boolean
  onChange: (isSelected: boolean) => void
}

/** An on/off setting that takes effect on the next action, so a switch rather than a checkbox. */
export function Toggle({ label, isSelected, onChange }: ToggleProps) {
  return (
    <Switch className={styles.toggle} isSelected={isSelected} onChange={onChange}>
      <span className={styles.track} aria-hidden="true" />
      {label}
    </Switch>
  )
}
