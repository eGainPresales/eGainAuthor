import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useConsoleStore } from '@/store/consoleStore'
import { useSessionStore } from '@/store/sessionStore'
import { articlePath, portalPath } from '@/utils/deepLinks'
import type { ArticleDetail, ReferencePage, ReferenceSection } from '@/types'
import styles from './Versions.module.css'

const PAGE_SIZE = 25

type Tab = 'usedBy' | 'uses'

/** Knowledge Hub order for "Used By" on an article. */
const USED_BY: { id: ReferenceSection; label: string }[] = [
  { id: 'articles', label: 'Articles' },
  { id: 'bookmarks', label: 'Bookmarks' },
  { id: 'cases', label: 'Cases' },
  { id: 'categories', label: 'Categories' },
  { id: 'portals', label: 'Portals' },
  { id: 'questions', label: 'Questions' },
  { id: 'resolutionCodes', label: 'Resolution Codes' },
  { id: 'suggestions', label: 'Suggestions' },
  { id: 'topics', label: 'Topics' },
  { id: 'workflows', label: 'Workflows' },
]
const USES: { id: ReferenceSection; label: string }[] = [{ id: 'usesArticles', label: 'Articles' }]

type SortKey = 'name' | 'displayId'

type Props = { open: boolean; onClose: () => void; article: ArticleDetail }

/**
 * References: where this article is used (Used By) and what it uses (Uses).
 * Every section loads in parallel; only sections with references are listed.
 */
export function ArticleReferencesModal({ open, onClose, article }: Props) {
  const getClient = useSessionStore((s) => s.getClient)
  const language = useConsoleStore((s) => s.language)
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('usedBy')
  const [pages, setPages] = useState<Partial<Record<ReferenceSection, ReferencePage>>>({})
  const [failed, setFailed] = useState<ReferenceSection[]>([])
  const [loading, setLoading] = useState(false)
  const [section, setSection] = useState<ReferenceSection | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'name', asc: true })

  const defs = tab === 'usedBy' ? USED_BY : USES

  const loadTab = useCallback(
    async (t: Tab) => {
      const list = t === 'usedBy' ? USED_BY : USES
      setLoading(true)
      setPages({})
      setFailed([])
      setSection(null)
      const client = getClient()
      const results = await Promise.allSettled(
        list.map((d) => client.listReferences(d.id, article.id, language, 1, PAGE_SIZE)),
      )
      const next: Partial<Record<ReferenceSection, ReferencePage>> = {}
      const bad: ReferenceSection[] = []
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') next[list[i].id] = r.value
        else bad.push(list[i].id)
      })
      setPages(next)
      setFailed(bad)
      setSection(list.find((d) => (next[d.id]?.total ?? 0) > 0)?.id ?? null)
      setLoading(false)
    },
    [article.id, language, getClient],
  )

  useEffect(() => {
    if (open) void loadTab(tab)
  }, [open, tab, loadTab])

  useEffect(() => {
    if (!open) setTab('usedBy')
  }, [open])

  const loadPage = async (s: ReferenceSection, p: number) => {
    setLoading(true)
    try {
      const res = await getClient().listReferences(s, article.id, language, p, PAGE_SIZE)
      setPages((prev) => ({ ...prev, [s]: res }))
    } finally {
      setLoading(false)
    }
  }

  const withData = defs.filter((d) => (pages[d.id]?.total ?? 0) > 0)
  const current = section ? pages[section] : undefined
  const currentLabel = defs.find((d) => d.id === section)?.label ?? ''

  const rows = useMemo(() => {
    const items = [...(current?.items ?? [])]
    items.sort((a, b) => {
      const va = (a[sort.key] ?? '').toString()
      const vb = (b[sort.key] ?? '').toString()
      const c = va.localeCompare(vb, undefined, { numeric: true, sensitivity: 'base' })
      return sort.asc ? c : -c
    })
    return items
  }, [current, sort])

  const sortBtn = (key: SortKey, label: string) => (
    <button
      type="button"
      className={styles.sortBtn}
      aria-label={`Sort by ${label}`}
      onClick={() => setSort((s) => ({ key, asc: s.key === key ? !s.asc : true }))}
    >
      {label}
      {sort.key === key ? (sort.asc ? ' ▲' : ' ▼') : ''}
    </button>
  )

  const open_ = (id: string, folderId?: string) => {
    if (section === 'articles' || section === 'usesArticles' || section === 'suggestions') {
      if (!folderId) return
      onClose()
      navigate(articlePath(folderId, id))
    } else if (section === 'portals') {
      onClose()
      navigate(portalPath(id))
    }
  }
  const clickable = (folderId?: string) =>
    section === 'portals' ||
    ((section === 'articles' || section === 'usesArticles' || section === 'suggestions') && Boolean(folderId))

  const totalPages = current ? Math.max(1, Math.ceil(current.total / PAGE_SIZE)) : 1

  return (
    <Modal open={open} title="References" size="xl" onClose={onClose}>
      <div className={styles.shell}>
        <div className={styles.refHead}>
          <span className={styles.refType}>Article</span>
          <strong>{article.name}</strong>
          <span className={styles.refId}>{article.alternateId || article.id}</span>
        </div>
        <div className={styles.tabs} role="tablist">
          {(
            [
              ['usedBy', 'Used By'],
              ['uses', 'Uses'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={clsx(styles.tab, tab === id && styles.tabActive)}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
          <span className={styles.toolbarSpacer} />
          <Button size="sm" variant="ghost" disabled={loading} onClick={() => void loadTab(tab)}>
            ↻ Refresh
          </Button>
        </div>
        <div className={styles.body}>
          <nav className={`${styles.sections} app-scroll`} aria-label="Reference types">
            {loading && !withData.length ? <p className={styles.note}>Loading…</p> : null}
            {withData.map((d) => (
              <button
                key={d.id}
                type="button"
                className={clsx(styles.sectionItem, d.id === section && styles.itemActive)}
                aria-current={d.id === section || undefined}
                onClick={() => setSection(d.id)}
              >
                <span>{d.label}</span>
                <span className={styles.sectionCount}>{pages[d.id]?.total}</span>
              </button>
            ))}
          </nav>
          <div className={styles.right}>
            {!loading && !withData.length ? (
              <div className={styles.empty}>
                {failed.length === defs.length
                  ? 'References could not be loaded.'
                  : 'No References available to display'}
              </div>
            ) : current ? (
              <div className={styles.refTableWrap}>
                <div className={styles.refTableHead}>
                  <strong>
                    {currentLabel} ({current.total})
                  </strong>
                  {failed.length ? (
                    <span className={styles.muted}>
                      Couldn't load: {failed.map((f) => defs.find((d) => d.id === f)?.label).join(', ')}
                    </span>
                  ) : null}
                </div>
                <div className={`${styles.refScroll} app-scroll`}>
                  <table className={styles.refTable}>
                    <thead>
                      <tr>
                        <th>{sortBtn('name', 'Name')}</th>
                        <th>{sortBtn('displayId', 'ID')}</th>
                        <th>Location</th>
                        <th>Owner</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={`${r.id}-${r.name}`}>
                          <td>
                            {clickable(r.folderId) ? (
                              <button type="button" className={styles.linkBtn} onClick={() => open_(r.id, r.folderId)}>
                                {r.name}
                              </button>
                            ) : (
                              r.name
                            )}
                          </td>
                          <td>{r.displayId ?? r.id}</td>
                          <td>{r.location || <em className={styles.muted}>—</em>}</td>
                          <td>{r.owner || <em className={styles.muted}>—</em>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {totalPages > 1 ? (
                  <div className={styles.pager}>
                    <Button size="sm" variant="ghost" disabled={current.page <= 1 || loading} onClick={() => section && void loadPage(section, current.page - 1)}>
                      ‹ Previous
                    </Button>
                    <span>
                      Page {current.page} of {totalPages}
                    </span>
                    <Button size="sm" variant="ghost" disabled={current.page >= totalPages || loading} onClick={() => section && void loadPage(section, current.page + 1)}>
                      Next ›
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className={styles.empty}>{loading ? 'Loading references…' : 'Choose a reference type'}</div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
