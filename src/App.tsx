import { useState, useEffect } from 'react'
import { TabPanel, Tabs, type Key } from 'react-aria-components'
import { Anchor, Clapperboard, FolderTree, Gauge } from 'lucide-react'
import { useApp } from './context/AppContext'
import { HostContextProvider, useHostContext } from './context/HostContext'
import { useHostTheme } from './hooks/useHostTheme'
import { useUpdateChecker } from './hooks/useUpdateChecker'
import { TwixtorTab } from './components/tabs/TwixtorTab'
import { AnchorPointTab } from './components/tabs/AnchorPointTab'
import { RenderSettingsTab } from './components/tabs/RenderSettingsTab'
import { SetupTab } from './components/tabs/SetupTab'
import { Dock, type DockItem } from './components/shell/Dock'
import styles from './App.module.css'

export type TabId = 'twixtor' | 'anchor' | 'render' | 'setup'

const TOOLS: DockItem<TabId>[] = [
  { id: 'twixtor', label: 'Twixtor', icon: Gauge },
  { id: 'anchor', label: 'Anchor point', short: 'Anchor', icon: Anchor },
  { id: 'render', label: 'Render', icon: Clapperboard },
  { id: 'setup', label: 'Setup', icon: FolderTree },
]

const DOCS_URL = 'https://toolsbydonyaep.vercel.app/extension/dony-tools'

export function App() {
  return (
    <HostContextProvider>
      <Shell />
    </HostContextProvider>
  )
}

function Shell() {
  const [activeTab, setActiveTab] = useState<TabId>('twixtor')
  const { version, openURL, setFlyoutMenu, addEventListener, removeEventListener } = useApp()
  const { refresh } = useHostContext()
  const update = useUpdateChecker(version)

  // Adopt After Effects' UI greys and follow its brightness slider.
  useHostTheme()

  useEffect(() => {
    const flyoutXML = `
      <Menu>
        <MenuItem Id="separator" Label="---" Enabled="false"/>
        <MenuItem Id="refreshPanel" Label="Refresh dony Tools v${version}" Enabled="true" Checked="false"/>
        <MenuItem Id="separator" Label="---" Enabled="false"/>
        <MenuItem Id="documentationLink" Label="Open Documentation" Enabled="true" Checked="false"/>
      </Menu>
    `
    setFlyoutMenu(flyoutXML)

    const handleFlyoutClick = (event: CSEvent) => {
      const data = event.data as unknown as { menuId: string }
      if (data.menuId === 'refreshPanel') location.reload()
      else if (data.menuId === 'documentationLink') openURL(DOCS_URL)
    }

    addEventListener('com.adobe.csxs.events.flyoutMenuClicked', handleFlyoutClick)
    return () => removeEventListener('com.adobe.csxs.events.flyoutMenuClicked', handleFlyoutClick)
  }, [version, openURL, setFlyoutMenu, addEventListener, removeEventListener])

  // A tool that opens reads the selection it is about to act on.
  useEffect(() => {
    refresh()
  }, [activeTab, refresh])

  // 1 to 4 switch tools while the panel has focus, unless the user is typing.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const target = e.target instanceof HTMLElement ? e.target : null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      // Lists type-ahead on digits, and an open dialog owns the keyboard.
      if (target && target.closest('[role="listbox"], [role="dialog"], [role="alertdialog"]')) return
      // react-aria builds the Tabs collection from a hidden copy inside a <template>, About
      // dialog included, so only a dialog outside one counts as open.
      const dialogs = document.querySelectorAll('[role="dialog"], [role="alertdialog"]')
      for (let i = 0; i < dialogs.length; i++) if (!dialogs[i].closest('template')) return
      const index = '1234'.indexOf(e.key)
      if (e.key.length === 1 && index !== -1) {
        e.preventDefault()
        setActiveTab(TOOLS[index].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <Tabs
      className={styles.shell}
      selectedKey={activeTab}
      onSelectionChange={(key: Key) => setActiveTab(key as TabId)}
    >
      {/* First in the DOM so Tab moves from the selected tool's tab into its panel; the dock
          is positioned at the bottom by CSS. */}
      <Dock items={TOOLS} update={update} />
      <TabPanel id="twixtor" className={styles.panel}>
        <TwixtorTab />
      </TabPanel>
      <TabPanel id="anchor" className={styles.panel}>
        <AnchorPointTab />
      </TabPanel>
      <TabPanel id="render" className={styles.panel}>
        <RenderSettingsTab />
      </TabPanel>
      <TabPanel id="setup" className={styles.panel}>
        <SetupTab />
      </TabPanel>
    </Tabs>
  )
}
