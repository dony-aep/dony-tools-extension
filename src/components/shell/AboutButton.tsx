import { useCallback } from 'react'
import { Button as AriaButton, Dialog, DialogTrigger, Heading, Popover } from 'react-aria-components'
import { CircleAlert, CircleArrowUp, CircleCheck, ExternalLink, Info, LoaderCircle } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { UpdateInfo } from '../../hooks/useUpdateChecker'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import styles from './Dock.module.css'

const DOCS_URL = 'https://toolsbydonyaep.vercel.app/extension/dony-tools'

interface AboutButtonProps {
  update: UpdateInfo
}

/** The dock's last button: version, update status and links, in a popover above it. */
export function AboutButton({ update }: AboutButtonProps) {
  const { evalHostScript, openURL, version } = useApp()

  const visitWebsite = useCallback(() => {
    evalHostScript('visitWebsite()')
  }, [evalHostScript])

  const label = `About dony Tools, version ${version}${update.status === 'available' ? ', update available' : ''}`
  const checkedTime = update.checkedAt
    ? `${('0' + update.checkedAt.getHours()).slice(-2)}:${('0' + update.checkedAt.getMinutes()).slice(-2)}`
    : null

  return (
    <DialogTrigger>
      <AriaButton className={`${styles.item} ${styles.about}`} aria-label={label}>
        <Icon icon={Info} size={16} />
        {update.status === 'available' && <span className={styles.dot} aria-hidden="true" />}
        <span className={styles.tip} aria-hidden="true">
          About · v{version}
        </span>
      </AriaButton>
      <Popover className={styles.popover} placement="top end" offset={10}>
        <Dialog className={styles.dialog} aria-label="About dony Tools">
          <Heading slot="title" className={styles.aboutTitle}>
            dony Tools <span className={styles.aboutVersion}>v{version}</span>
          </Heading>
          <p className={styles.aboutText}>
            Retiming, anchor points, render queue and project setup for After Effects.
          </p>

          <div className={styles.updateState} role="status">
            {update.status === 'checking' && (
              <p className={styles.state}>
                <Icon icon={LoaderCircle} size={15} className={styles.spin} />
                Checking for updates…
              </p>
            )}
            {update.status === 'current' && (
              <>
                <p className={styles.state}>
                  <Icon icon={CircleCheck} size={15} />
                  Up to date
                </p>
                {checkedTime && <p className={styles.stateDetail}>Checked at {checkedTime}</p>}
                <AriaButton className={styles.link} onPress={update.recheck}>
                  Check again
                </AriaButton>
              </>
            )}
            {update.status === 'available' && (
              <>
                <p className={styles.state}>
                  <Icon icon={CircleArrowUp} size={15} />v{update.latestVersion} is available
                </p>
                <p className={styles.stateDetail}>You have v{version}</p>
                <Button variant="key" block onPress={() => update.releaseUrl && openURL(update.releaseUrl)}>
                  Download v{update.latestVersion}
                </Button>
              </>
            )}
            {update.status === 'failed' && (
              <>
                <p className={styles.state}>
                  <Icon icon={CircleAlert} size={15} />
                  Couldn't check for updates
                </p>
                <p className={styles.stateDetail}>GitHub didn't answer. Check your connection.</p>
                <AriaButton className={styles.link} onPress={update.recheck}>
                  Try again
                </AriaButton>
              </>
            )}
          </div>

          <div className={styles.links}>
            <AriaButton className={styles.navLink} onPress={visitWebsite}>
              Website
              <Icon icon={ExternalLink} size={13} />
            </AriaButton>
            <AriaButton className={styles.navLink} onPress={() => openURL(DOCS_URL)}>
              Documentation
              <Icon icon={ExternalLink} size={13} />
            </AriaButton>
          </div>
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}
