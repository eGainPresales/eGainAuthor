import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { isCheckedOutByUser } from '@/api/mappers'
import { useConsoleStore } from '@/store/consoleStore'
import { useSessionStore } from '@/store/sessionStore'
import { useToastStore } from '@/store/toastStore'
import { formatDate } from '@/utils/format'
import type { ArticleDetail, ArticleVersion, ArticleVersionDetail } from '@/types'
import { HtmlPreview } from './HtmlPreview'
import { versionBadge } from './versionBadge'
import styles from './Versions.module.css'

const PAGE_SIZE = 25

function htmlToText(html?: string): string {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.prop}>
      <span>{label}</span>
      <span>{children || <em className={styles.muted}>—</em>}</span>
    </div>
  )
}

type Props = {
  open: boolean
  onClose: () => void
  article: ArticleDetail
}

/**
 * Article Versions: list of every version (newest first) with a detail pane
 * (content preview + properties). Revert, delete, version summary and cancel
 * scheduled publish need the article checked out by you; compare needs two
 * checked versions.
 */
export function ArticleVersionsModal({ open, onClose, article }: Props) {
  const getClient = useSessionStore((s) => s.getClient)
  const user = useSessionStore((s) => s.user)
  const language = useConsoleStore((s) => s.language)
  const articleDirty = useConsoleStore((s) => s.articleDirty)
  const refreshArticle = useConsoleStore((s) => s.refreshArticle)
  const pushToast = useToastStore((s) => s.push)
  const canEdit = isCheckedOutByUser(article, user)

  const [page, setPage] = useState(1)
  const [versions, setVersions] = useState<ArticleVersion[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [checked, setChecked] = useState<string[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<ArticleVersionDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [compare, setCompare] = useState<[ArticleVersionDetail, ArticleVersionDetail] | null>(null)
  const [busy, setBusy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [labelEdit, setLabelEdit] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmRevert, setConfirmRevert] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const latestId = useRef<string | null>(null)
  const selectedIdRef = useRef(selectedId)
  selectedIdRef.current = selectedId

  const load = useCallback(
    async (p: number, keepSelection = false) => {
      setLoading(true)
      setError('')
      try {
        const res = await getClient().listVersions(article.id, language, p, PAGE_SIZE)
        setVersions(res.versions)
        setTotal(res.total)
        setPage(p)
        if (p === 1) latestId.current = res.versions[0]?.id ?? null
        setChecked((c) => c.filter((id) => res.versions.some((v) => v.id === id)))
        if (!keepSelection || !res.versions.some((v) => v.id === selectedIdRef.current)) {
          setSelectedId(res.versions[0]?.id ?? null)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load versions')
      } finally {
        setLoading(false)
      }
    },
    [article.id, language, getClient],
  )
  useEffect(() => {
    if (!open) return
    setChecked([])
    setCompare(null)
    setSelectedId(null)
    setDetail(null)
    void load(1)
  }, [open, load])

  // Load the selected version's detail.
  useEffect(() => {
    if (!open || !selectedId) {
      setDetail(null)
      return
    }
    let cancelled = false
    setDetailLoading(true)
    setMenuOpen(false)
    setLabelEdit(null)
    getClient()
      .getVersion(article.id, selectedId, language)
      .then((d) => !cancelled && setDetail(d))
      .catch((err) => {
        if (cancelled) return
        setDetail(null)
        pushToast({ type: 'error', message: err instanceof Error ? err.message : 'Could not load the version' })
      })
      .finally(() => !cancelled && setDetailLoading(false))
    return () => {
      cancelled = true
    }
  }, [open, selectedId, article.id, language, getClient, pushToast])

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [menuOpen])

  const checkedVersions = versions.filter((v) => checked.includes(v.id))
  const isLatest = (v: ArticleVersion) => v.id === latestId.current
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const lockedByOther = article.checkedOut && !canEdit
  const gate = !canEdit
    ? lockedByOther
      ? `Checked out by ${article.checkedOutBy || 'another user'}`
      : 'Check out the article to change its versions'
    : ''

  const revertReason =
    gate ||
    (checkedVersions.length !== 1
      ? 'Check one version to revert to'
      : total < 2
        ? 'There is only one version'
        : isLatest(checkedVersions[0])
          ? 'This is already the latest version'
          : articleDirty
            ? 'Save or discard your editor changes first'
            : '')
  const deleteBlocked = checkedVersions.find(
    (v) => isLatest(v) || v.isLive || v.state === 'transient' || v.state === 'published',
  )
  const deleteReason =
    gate ||
    (checkedVersions.length === 0
      ? 'Check the versions to delete'
      : deleteBlocked
        ? `Version ${deleteBlocked.versionNumber ?? ''} can't be deleted: the latest, live, working and published versions are kept`
        : total <= 1
          ? 'An article keeps at least one version'
          : '')
  const compareReason = checkedVersions.length !== 2 ? 'Check two versions to compare' : ''

  const act = async (fn: () => Promise<void>, ok: string | null, fail: string) => {
    setBusy(true)
    try {
      await fn()
      if (ok) pushToast({ type: 'success', message: ok })
    } catch (err) {
      pushToast({ type: 'error', message: err instanceof Error && err.message ? err.message : fail })
    } finally {
      setBusy(false)
    }
  }

  const doRevert = () =>
    act(
      async () => {
        const v = checkedVersions[0]
        await getClient().revertToVersion(article.id, v, language)
        setChecked([])
        await load(1)
        await refreshArticle()
      },
      `Reverted to version ${checkedVersions[0]?.versionNumber ?? ''}`,
      'Could not revert to that version',
    )

  const doDelete = () =>
    act(
      async () => {
        await getClient().deleteVersions(article.id, checked, language)
        const remaining = total - checked.length
        setChecked([])
        const lastPage = Math.max(1, Math.ceil(remaining / PAGE_SIZE))
        await load(Math.min(page, lastPage))
      },
      checked.length === 1 ? 'Version deleted' : `${checked.length} versions deleted`,
      'Could not delete the versions',
    )

  const doCompare = () =>
    act(
      async () => {
        const [a, b] = checkedVersions
        const [da, db] = await Promise.all([
          getClient().getVersion(article.id, a.id, language),
          getClient().getVersion(article.id, b.id, language),
        ])
        // Older on the left.
        const older = Number(da.versionNumber ?? 0) <= Number(db.versionNumber ?? 0) ? da : db
        setCompare(older === da ? [da, db] : [db, da])
      },
      null,
      'Could not load the versions to compare',
    )

  const saveLabel = () => {
    if (!detail || labelEdit == null) return
    const label = labelEdit.trim()
    void act(
      async () => {
        await getClient().editVersionLabel(article.id, detail, label, language)
        setLabelEdit(null)
        setDetail({ ...detail, label })
        setVersions((vs) => vs.map((v) => (v.id === detail.id ? { ...v, label } : v)))
      },
      'Version summary saved',
      'Could not save the version summary',
    )
  }

  const cancelScheduled = () => {
    if (!detail) return
    void act(
      async () => {
        await getClient().cancelScheduledVersion(article.id, detail, language)
        await load(page, true)
        setDetail({ ...detail, publishCanceled: true })
        await refreshArticle()
      },
      'Scheduled publish canceled',
      'Could not cancel the scheduled publish',
    )
  }

  const copy = async (withMeta: boolean) => {
    setMenuOpen(false)
    if (!detail) return
    const text = withMeta
      ? [
          `Title: ${detail.name ?? article.name}`,
          `Version: ${detail.versionNumber ?? ''}`,
          detail.label ? `Version summary: ${detail.label}` : '',
          detail.description ? `Description: ${detail.description}` : '',
          detail.summary ? `Summary: ${detail.summary}` : '',
          detail.keywords ? `Keywords: ${detail.keywords}` : '',
          '',
          htmlToText(detail.content),
        ]
          .filter((l, i, all) => l !== '' || all[i - 1] !== '')
          .join('\n')
      : htmlToText(detail.content)
    try {
      await navigator.clipboard.writeText(text)
      pushToast({ type: 'success', message: 'Copied' })
    } catch {
      pushToast({ type: 'error', message: 'The browser blocked clipboard access' })
    }
  }

  const badge = detail ? versionBadge(detail) : null
  const start = total ? (page - 1) * PAGE_SIZE + 1 : 0
  const end = Math.min(total, page * PAGE_SIZE)

  const toolbar = (
    <div className={styles.toolbar}>
      <Button size="sm" disabled={Boolean(revertReason) || busy} title={revertReason || 'Make a copy of this version the latest version'} onClick={() => setConfirmRevert(true)}>
        ↺ Revert
      </Button>
      <Button size="sm" disabled={Boolean(compareReason) || busy} title={compareReason || 'Compare the two checked versions'} onClick={() => void doCompare()}>
        ⇄ Compare
      </Button>
      <Button size="sm" variant="danger" disabled={Boolean(deleteReason) || busy} title={deleteReason || 'Delete the checked versions'} onClick={() => setConfirmDelete(true)}>
        🗑 Delete
      </Button>
      {checked.length ? <span className={styles.checkedNote}>{checked.length} checked</span> : null}
      <span className={styles.toolbarSpacer} />
      {gate ? <span className={styles.gate}>{gate}</span> : null}
      <span className={styles.count}>
        {total ? `${start}–${end} of ${total}` : ''}
      </span>
      <Button size="sm" variant="ghost" icon aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => void load(page - 1)}>
        ‹
      </Button>
      <Button size="sm" variant="ghost" icon aria-label="Next page" disabled={page >= pages || loading} onClick={() => void load(page + 1)}>
        ›
      </Button>
    </div>
  )

  const list = (
    <div className={`${styles.list} app-scroll`} role="listbox" aria-label="Versions">
      {loading && !versions.length ? <p className={styles.note}>Loading versions…</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
      {!loading && !error && !versions.length ? <p className={styles.note}>No versions to display.</p> : null}
      {versions.map((v) => {
        const b = versionBadge(v)
        return (
          <div
            key={v.id}
            role="option"
            aria-selected={v.id === selectedId}
            tabIndex={0}
            className={clsx(styles.item, v.id === selectedId && styles.itemActive)}
            onClick={() => {
              setCompare(null)
              setSelectedId(v.id)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setCompare(null)
                setSelectedId(v.id)
              }
            }}
          >
            <input
              type="checkbox"
              aria-label={`Check version ${v.versionNumber ?? v.id}`}
              checked={checked.includes(v.id)}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) =>
                setChecked((c) => (e.target.checked ? [...c, v.id] : c.filter((x) => x !== v.id)))
              }
            />
            <div className={styles.itemBody}>
              <div className={styles.itemTop}>
                <strong className={styles.itemName}>{v.name || article.name}</strong>
                <span className={clsx(styles.badge, styles[`tone_${b.tone}`])}>
                  {b.tone === 'working' ? '🔒 ' : ''}
                  {b.text}
                </span>
              </div>
              <div className={styles.itemMeta}>
                Version {v.versionNumber ?? '—'} | {v.lastModifiedBy || v.createdBy || 'Unknown user'}
                {v.lastModifiedDate || v.createdDate ? ` · ${formatDate(v.lastModifiedDate || v.createdDate)}` : ''}
              </div>
              {v.label ? <div className={styles.itemLabel}>{v.label}</div> : null}
            </div>
          </div>
        )
      })}
    </div>
  )

  const detailPane = compare ? (
    <CompareView pair={compare} onBack={() => setCompare(null)} />
  ) : detail ? (
    <div className={styles.detail}>
      <div className={styles.contentCol}>
        <div className={styles.detailHead}>
          <div className={styles.detailTitleWrap}>
            <h3 className={styles.detailTitle}>{detail.name || article.name}</h3>
            <span className={styles.detailSub}>
              Version {detail.versionNumber ?? '—'}
              {badge ? (
                <span className={clsx(styles.badge, styles[`tone_${badge.tone}`])}>{badge.text}</span>
              ) : null}
            </span>
          </div>
          <div className={styles.menuWrap} ref={menuRef}>
            <Button size="sm" variant="ghost" icon aria-label="Version actions" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              ⋮
            </Button>
            {menuOpen ? (
              <div className={styles.menu} role="menu">
                <button type="button" role="menuitem" onClick={() => void copy(false)}>
                  Copy content
                </button>
                <button type="button" role="menuitem" onClick={() => void copy(true)}>
                  Copy content with metadata
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canEdit}
                  title={gate || undefined}
                  onClick={() => {
                    setMenuOpen(false)
                    setLabelEdit(detail.label ?? '')
                  }}
                >
                  Edit version summary
                </button>
              </div>
            ) : null}
          </div>
        </div>
        {badge?.tone === 'scheduled' ? (
          <div className={styles.scheduled}>
            <span>Scheduled publish: {formatDate(detail.availabilityDate)}</span>
            <Button size="sm" disabled={!canEdit || busy} title={gate || undefined} onClick={cancelScheduled}>
              Cancel publish
            </Button>
          </div>
        ) : null}
        {labelEdit != null ? (
          <div className={styles.labelEdit}>
            <label>
              Version summary
              <textarea
                value={labelEdit}
                maxLength={255}
                autoFocus
                onChange={(e) => setLabelEdit(e.target.value)}
              />
            </label>
            <div>
              <Button size="sm" variant="ghost" onClick={() => setLabelEdit(null)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" disabled={busy} onClick={saveLabel}>
                Save
              </Button>
            </div>
          </div>
        ) : detail.label ? (
          <p className={styles.labelText}>{detail.label}</p>
        ) : null}
        <HtmlPreview className={styles.preview} html={detail.content} title={`Version ${detail.versionNumber ?? ''} content`} />
      </div>
      <div className={`${styles.propsCol} app-scroll`}>
        <section>
          <h4>Properties</h4>
          <Row label="Last modified by">{detail.lastModifiedBy}</Row>
          <Row label="Last modified on">{formatDate(detail.lastModifiedDate)}</Row>
          <Row label="Created by">{detail.createdBy ?? article.createdBy}</Row>
          <Row label="Created on">{formatDate(detail.createdDate ?? article.createdDate)}</Row>
          <Row label="Owned by">{detail.ownedBy ?? article.author}</Row>
          <Row label="Language">{article.language || language}</Row>
          {detail.translationStatus ? (
            <Row label="Translation status">
              {detail.translationStatus === 'upto_date' ? 'Up to date' : 'Outdated'}
            </Row>
          ) : null}
        </section>
        <section>
          <h4>Publishing dates</h4>
          <Row label="Availability date">{detail.availabilityDate ? formatDate(detail.availabilityDate) : ''}</Row>
          <Row label="Expiration date">{detail.expirationDate ? formatDate(detail.expirationDate) : ''}</Row>
        </section>
        <section>
          <h4>Article type</h4>
          <Row label="Type">{detail.articleType ?? article.articleType}</Row>
        </section>
        <section>
          <h4>Metadata</h4>
          <Row label="Description">{detail.description}</Row>
          <Row label="Summary">{detail.summary}</Row>
          <Row label="Keywords">{detail.keywords}</Row>
        </section>
        <section>
          <h4>Attachments</h4>
          {detail.attachments?.length ? (
            <ul className={styles.attachList}>
              {detail.attachments.map((a) => (
                <li key={a.id}>{a.name}</li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>No attachments</p>
          )}
        </section>
      </div>
    </div>
  ) : (
    <div className={styles.empty}>{detailLoading ? 'Loading version…' : 'No data to display'}</div>
  )

  return (
    <>
      <Modal open={open} title="Article Versions" size="xl" onClose={onClose}>
        <div className={styles.shell}>
          {toolbar}
          <div className={styles.body}>
            {list}
            <div className={styles.right}>{detailPane}</div>
          </div>
        </div>
      </Modal>
      <Modal
        open={confirmRevert}
        title="Revert to this version?"
        onClose={() => setConfirmRevert(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmRevert(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setConfirmRevert(false)
                void doRevert()
              }}
            >
              Revert
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          A copy of version {checkedVersions[0]?.versionNumber ?? ''} becomes the latest version of
          “{article.name}”. Older versions are kept.
        </p>
      </Modal>
      <Modal
        open={confirmDelete}
        title="Delete Article Versions"
        onClose={() => setConfirmDelete(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmDelete(false)
                void doDelete()
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          Delete {checked.length === 1 ? 'version' : 'versions'}{' '}
          {checkedVersions.map((v) => v.versionNumber).join(', ')}? This can't be undone.
        </p>
      </Modal>
    </>
  )
}

/** Side-by-side comparison of two versions; changed fields are highlighted. */
function CompareView({
  pair,
  onBack,
}: {
  pair: [ArticleVersionDetail, ArticleVersionDetail]
  onBack: () => void
}) {
  const [a, b] = pair
  const fields: { label: string; get: (v: ArticleVersionDetail) => string | undefined }[] = [
    { label: 'Title', get: (v) => v.name },
    { label: 'Version summary', get: (v) => v.label },
    { label: 'Status', get: (v) => versionBadge(v).text },
    { label: 'Last modified', get: (v) => [v.lastModifiedBy, formatDate(v.lastModifiedDate)].filter(Boolean).join(' · ') },
    { label: 'Article type', get: (v) => v.articleType },
    { label: 'Description', get: (v) => v.description },
    { label: 'Summary', get: (v) => v.summary },
    { label: 'Keywords', get: (v) => v.keywords },
    { label: 'Availability date', get: (v) => (v.availabilityDate ? formatDate(v.availabilityDate) : undefined) },
    { label: 'Expiration date', get: (v) => (v.expirationDate ? formatDate(v.expirationDate) : undefined) },
    { label: 'Attachments', get: (v) => v.attachments?.map((x) => x.name).join(', ') },
  ]
  const contentChanged = (a.content ?? '') !== (b.content ?? '')
  return (
    <div className={styles.compare}>
      <div className={styles.compareHead}>
        <Button size="sm" variant="ghost" onClick={onBack}>
          ← Back to version
        </Button>
        <span>
          Comparing version {a.versionNumber} with version {b.versionNumber}
          {contentChanged ? '' : ' · content is identical'}
        </span>
      </div>
      <div className={`${styles.compareGrid} app-scroll`}>
        <div className={styles.compareLabel} />
        <div className={styles.compareColHead}>Version {a.versionNumber}</div>
        <div className={styles.compareColHead}>Version {b.versionNumber}</div>
        {fields.map((f) => {
          const va = f.get(a) ?? ''
          const vb = f.get(b) ?? ''
          const diff = va !== vb
          return (
            <div key={f.label} className={styles.compareRow} data-diff={diff || undefined}>
              <div className={styles.compareLabel}>{f.label}</div>
              <div>{va || <em className={styles.muted}>—</em>}</div>
              <div>{vb || <em className={styles.muted}>—</em>}</div>
            </div>
          )
        })}
        <div className={styles.compareRow} data-diff={contentChanged || undefined}>
          <div className={styles.compareLabel}>Content</div>
          <HtmlPreview className={styles.comparePreview} html={a.content} title={`Version ${a.versionNumber} content`} />
          <HtmlPreview className={styles.comparePreview} html={b.content} title={`Version ${b.versionNumber} content`} />
        </div>
      </div>
    </div>
  )
}
