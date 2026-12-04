import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Info } from 'lucide-react'
import { Icon } from '../ui/Icon'
import styles from './ToolView.module.css'

interface ToolViewProps {
  title: string
  /** What the tool would act on, read from the host. */
  context?: ReactNode
  /** Sits before the title, e.g. a back button. */
  leading?: ReactNode
  /** Sits at the far right of the header, after the context. */
  trailing?: ReactNode
  children: ReactNode
  /** The tool's one primary action and its reason line. Stays put while the body scrolls. */
  footer: ReactNode
}

/**
 * One tool on screen: header, a body that is the only thing that scrolls, and a footer
 * with the primary action. The footer's bottom padding is the dock's lane, so the dock
 * floats over that margin and never over a control.
 */
export function ToolView({ title, context, leading, trailing, children, footer }: ToolViewProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const [hasScrollbar, setHasScrollbar] = useState(false)

  // The gutter narrows when the content overflows. The scroll box keeps its size when its
  // content grows, so the child is observed as well.
  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    const check = () => setHasScrollbar(el.scrollHeight > el.clientHeight)
    check()
    const observer = new ResizeObserver(check)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={styles.view}>
      <header className={styles.header}>
        {leading}
        <h1 className={styles.title}>{title}</h1>
        {context && <div className={styles.context}>{context}</div>}
        {trailing}
      </header>
      <div ref={bodyRef} className={`${styles.body}${hasScrollbar ? ` ${styles.hasScrollbar}` : ''}`}>
        <div className={styles.inner}>{children}</div>
      </div>
      <footer className={styles.footer}>{footer}</footer>
    </div>
  )
}

interface ContextLabelProps {
  icon?: LucideIcon
  children: ReactNode
}

/** The short readout in the header: "clip_03.mp4 · 4.0 s". */
export function ContextLabel({ icon, children }: ContextLabelProps) {
  return (
    <>
      {icon && <Icon icon={icon} size={12} />}
      <span className={styles.contextText}>{children}</span>
    </>
  )
}

interface ReasonProps {
  id?: string
  /** A blocking reason gets the info icon; a plain note does not. */
  blocking?: boolean
  children: ReactNode
}

/** The line under the primary action: why it is disabled, or what it will do. */
export function Reason({ id, blocking = false, children }: ReasonProps) {
  return (
    <p className={styles.reason} id={id}>
      {blocking && <Icon icon={Info} size={13} />}
      <span className={styles.reasonText}>{children}</span>
    </p>
  )
}
