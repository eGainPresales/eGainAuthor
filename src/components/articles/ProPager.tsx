import { useEffect, useState } from 'react'
import { IconChevronLeft, IconChevronRight } from '@/components/common/ProIcons'
import styles from './ArticleList.module.css'

/** Pro list footer: « ‹ [page] of N › ». */
export function ProPager({
  page,
  pageCount,
  onPage,
}: {
  page: number
  pageCount: number
  onPage: (page: number) => void
}) {
  const [draft, setDraft] = useState(String(page))
  useEffect(() => setDraft(String(page)), [page])

  const commit = () => {
    const n = Number.parseInt(draft, 10)
    if (Number.isFinite(n)) onPage(Math.min(pageCount, Math.max(1, n)))
    else setDraft(String(page))
  }

  return (
    <div className={styles.proPager}>
      <button type="button" aria-label="First page" disabled={page <= 1} onClick={() => onPage(1)}>
        <IconChevronLeft />
        <IconChevronLeft />
      </button>
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        <IconChevronLeft />
      </button>
      <input
        aria-label="Page"
        inputMode="numeric"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
        }}
      />
      <span>of {pageCount}</span>
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= pageCount}
        onClick={() => onPage(page + 1)}
      >
        <IconChevronRight />
      </button>
      <button
        type="button"
        aria-label="Last page"
        disabled={page >= pageCount}
        onClick={() => onPage(pageCount)}
      >
        <IconChevronRight />
        <IconChevronRight />
      </button>
    </div>
  )
}
