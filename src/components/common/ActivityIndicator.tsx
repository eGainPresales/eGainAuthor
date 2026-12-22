import { useEffect } from 'react'
import { installClickTracking, useActivityStore } from '@/store/activityStore'
import styles from './ActivityIndicator.module.css'

/** Global "working" feedback: top progress bar + a "Working…" pill. */
export function ActivityIndicator() {
  const busy = useActivityStore((s) => s.busy)
  useEffect(() => installClickTracking(), [])
  return (
    <>
      <div className={styles.bar} data-on={busy || undefined} aria-hidden />
      <div className={styles.pill} data-on={busy || undefined} role="status" aria-live="polite">
        {busy ? (
          <>
            <span className={styles.spinner} aria-hidden />
            Working…
          </>
        ) : null}
      </div>
    </>
  )
}
