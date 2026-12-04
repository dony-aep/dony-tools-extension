import type { ReactNode } from 'react'
import styles from './Section.module.css'

interface SectionProps {
  title: string
  /** One line explaining what the controls below do. */
  description?: string
  /** A small control at the right of the title, such as a refresh or reset button. */
  action?: ReactNode
  id?: string
  children: ReactNode
}

/** A titled group of controls. Sections separate themselves with a hairline. */
export function Section({ title, description, action, id, children }: SectionProps) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.head}>
        <h2 className={styles.title} id={id}>
          {title}
        </h2>
        {action}
      </div>
      {description && <p className={styles.description}>{description}</p>}
      <div className={styles.body}>{children}</div>
    </section>
  )
}
