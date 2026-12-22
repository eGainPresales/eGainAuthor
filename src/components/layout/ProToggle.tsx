import { useUiStore } from '@/store/uiStore'
import styles from './ProToggle.module.css'

/** Small header slider: knob to the right = Pro UI. */
export function ProToggle() {
  const proMode = useUiStore((s) => s.proMode)
  const setProMode = useUiStore((s) => s.setProMode)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={proMode}
      aria-label="Pro view"
      title={proMode ? 'Switch to the classic view' : 'Switch to the Pro view'}
      className={styles.toggle}
      onClick={() => setProMode(!proMode)}
    >
      <span className={styles.track} data-on={proMode || undefined}>
        <span className={styles.knob} />
      </span>
      <span className={styles.label} data-on={proMode || undefined}>
        Pro
      </span>
    </button>
  )
}
