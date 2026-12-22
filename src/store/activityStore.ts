import { create } from 'zustand'

/**
 * App-wide "the system is working" state.
 *
 * Every ApiClient call (live and demo) goes through `trackActivity`, so any
 * button that starts work lights up the global indicator. The button that was
 * clicked just before the work started also gets `data-busy` (a spinner, see
 * tokens.css) until all work finishes. The indicator stays up for at least
 * MIN_VISIBLE_MS so instant (demo) calls still give visible feedback.
 */

const MIN_VISIBLE_MS = 450
/** Work that starts this soon after a click is attributed to that click. */
const CLICK_WINDOW_MS = 600

type ActivityState = {
  /** True while work is running (or within the minimum display time). */
  busy: boolean
}

export const useActivityStore = create<ActivityState>(() => ({ busy: false }))

let pending = 0
let shownAt = 0
let hideTimer: number | undefined
const busyButtons = new Set<HTMLElement>()
let lastClick: { el: HTMLElement; at: number } | null = null

function isDisabledControl(el: HTMLElement): boolean {
  return el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true'
}

/** Remember the last pressed button so work it starts can be shown on it. */
export function installClickTracking(): () => void {
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.(
      'button, [role="button"], [role="menuitem"], [role="tab"], [role="switch"], a[href]',
    ) as HTMLElement | null
    if (el && !isDisabledControl(el)) lastClick = { el, at: performance.now() }
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const el = document.activeElement as HTMLElement | null
    if (el && el !== document.body) lastClick = { el, at: performance.now() }
  }
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKey, true)
  return () => {
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('keydown', onKey, true)
  }
}

function markClickedButton() {
  if (!lastClick || performance.now() - lastClick.at > CLICK_WINDOW_MS) return
  const { el } = lastClick
  if (!el.isConnected || busyButtons.has(el)) return
  el.setAttribute('data-busy', 'true')
  el.setAttribute('aria-busy', 'true')
  busyButtons.add(el)
}

function begin() {
  pending += 1
  markClickedButton()
  if (hideTimer !== undefined) {
    window.clearTimeout(hideTimer)
    hideTimer = undefined
  }
  if (!useActivityStore.getState().busy) {
    shownAt = performance.now()
    document.documentElement.setAttribute('data-busy', 'true')
    useActivityStore.setState({ busy: true })
  }
}

function finishNow() {
  hideTimer = undefined
  if (pending > 0) return
  for (const el of busyButtons) {
    el.removeAttribute('data-busy')
    el.removeAttribute('aria-busy')
  }
  busyButtons.clear()
  document.documentElement.removeAttribute('data-busy')
  useActivityStore.setState({ busy: false })
}

function end() {
  pending = Math.max(0, pending - 1)
  if (pending > 0) return
  const wait = Math.max(0, MIN_VISIBLE_MS - (performance.now() - shownAt))
  if (hideTimer !== undefined) window.clearTimeout(hideTimer)
  hideTimer = window.setTimeout(finishNow, wait)
}

/** Show the working indicator while `work` runs. */
export function trackActivity<T>(work: Promise<T>): Promise<T> {
  begin()
  return work.finally(end)
}

/** Wrap every async method of an object so its calls are tracked. */
export function withActivity<T extends object>(target: T): T {
  const wrapped = {} as Record<string, unknown>
  for (const [key, value] of Object.entries(target)) {
    wrapped[key] =
      typeof value === 'function'
        ? (...args: unknown[]) => {
            const result = (value as (...a: unknown[]) => unknown).apply(target, args)
            return result instanceof Promise ? trackActivity(result) : result
          }
        : value
  }
  return wrapped as T
}
