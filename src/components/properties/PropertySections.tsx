import { useEffect, useRef, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { SearchInput } from '@/components/common/SearchInput'
import { useConsoleStore } from '@/store/consoleStore'
import { useSessionStore } from '@/store/sessionStore'
import { formatDate, formatShortDate } from '@/utils/format'
import type { ArticleSummary, CustomAttributeDef, TopicNode, TopicRef } from '@/types'
import type { PropertiesForm } from './usePropertiesForm'
import styles from './PropertySections.module.css'

type P = { form: PropertiesForm }

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <div className={styles.label}>{label}</div>
      <div className={styles.value}>{children}</div>
      {hint ? <div className={styles.hint}>{hint}</div> : null}
    </div>
  )
}

function ReadOnly({ value }: { value?: string }) {
  return value ? <span>{value}</span> : <span className={styles.empty}>—</span>
}

export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  label: string
}) {
  return (
    <span className={styles.switchRow}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={styles.switch}
        data-on={checked || undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
      {checked ? 'Yes' : 'No'}
    </span>
  )
}

// ---- Version fields ---------------------------------------------------------

export function GeneralSection({ form }: P) {
  const { canEdit } = form
  return (
    <>
      <Field label="Description">
        {canEdit ? (
          <textarea
            className={clsx(styles.input, styles.textarea)}
            value={form.description}
            onChange={(e) => form.setDescription(e.target.value)}
            maxLength={1024}
          />
        ) : (
          <ReadOnly value={form.description} />
        )}
      </Field>
      <Field label="Keywords" hint={canEdit ? 'Separate keywords with commas' : undefined}>
        {canEdit ? (
          <input
            className={styles.input}
            value={form.keywords}
            onChange={(e) => form.setKeywords(e.target.value)}
          />
        ) : (
          <ReadOnly value={form.keywords} />
        )}
      </Field>
      <Field label="Summary">
        {canEdit ? (
          <textarea
            className={clsx(styles.input, styles.textarea)}
            value={form.summary}
            onChange={(e) => form.setSummary(e.target.value)}
          />
        ) : (
          <ReadOnly value={form.summary} />
        )}
      </Field>
    </>
  )
}

export function DatesSection({ form }: P) {
  const { canEdit, articleDetail } = form
  return (
    <>
      <Field
        label="Availability Date"
        hint={canEdit ? 'Publishing resets this to the publish time unless a later date is set' : undefined}
      >
        {canEdit ? (
          <input
            type="datetime-local"
            className={styles.input}
            value={form.availability}
            onChange={(e) => form.setAvailability(e.target.value)}
          />
        ) : (
          <ReadOnly value={formatShortDate(articleDetail?.availableDate || articleDetail?.publishDate, true)} />
        )}
      </Field>
      <Field label="Expiration Date">
        {canEdit ? (
          <input
            type="datetime-local"
            className={styles.input}
            value={form.expiration}
            onChange={(e) => form.setExpiration(e.target.value)}
          />
        ) : (
          <ReadOnly value={articleDetail?.expiryDate ? formatShortDate(articleDetail.expiryDate, true) : undefined} />
        )}
      </Field>
    </>
  )
}

export function TypeSection({ form }: P) {
  return (
    <Field label="Type">
      {form.canEdit ? (
        <select
          className={styles.input}
          value={form.articleType}
          onChange={(e) => form.setArticleType(e.target.value)}
        >
          {form.typeOptions.some((t) => t.name === form.articleType) ? null : (
            <option value={form.articleType}>{form.articleType}</option>
          )}
          {form.typeOptions.map((t) => (
            <option key={t.id} value={t.name}>
              {t.name}
            </option>
          ))}
        </select>
      ) : (
        <ReadOnly value={form.articleType} />
      )}
    </Field>
  )
}

export function AiSection({ form }: P) {
  return (
    <Field label="Allow Generative AI to use this article">
      {form.canEdit ? (
        <Switch
          checked={form.includeGenAI}
          onChange={form.setIncludeGenAI}
          label="Allow Generative AI to use this article"
        />
      ) : (
        <span>{form.includeGenAI ? 'Yes' : 'No'}</span>
      )}
    </Field>
  )
}

// ---- Custom attributes -------------------------------------------------------

function CustomAttributeInput({
  def,
  values,
  onChange,
}: {
  def: CustomAttributeDef
  values: string[]
  onChange: (v: string[]) => void
}) {
  const v = values[0] ?? ''
  if (def.options?.length && def.multiSelect) {
    return (
      <div className={styles.checkList}>
        {def.options.map((o) => (
          <label key={o.value}>
            <input
              type="checkbox"
              checked={values.includes(o.value)}
              onChange={(e) =>
                onChange(e.target.checked ? [...values, o.value] : values.filter((x) => x !== o.value))
              }
            />
            {o.label}
          </label>
        ))}
      </div>
    )
  }
  if (def.options?.length) {
    return (
      <select className={styles.input} value={v} onChange={(e) => onChange(e.target.value ? [e.target.value] : [])}>
        <option value="">—</option>
        {def.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    )
  }
  if (def.dataType.includes('bool')) {
    return (
      <select className={styles.input} value={v} onChange={(e) => onChange(e.target.value ? [e.target.value] : [])}>
        <option value="">—</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    )
  }
  const type = def.dataType.includes('date')
    ? 'date'
    : /int|long|number|decimal|float|double/.test(def.dataType)
      ? 'number'
      : 'text'
  return (
    <input
      className={styles.input}
      type={type}
      value={type === 'date' ? v.slice(0, 10) : v}
      maxLength={def.maxLength}
      onChange={(e) => onChange(e.target.value ? [e.target.value] : [])}
    />
  )
}

export function CustomAttributesSection({ form }: P) {
  const known = new Set(form.defs.map((d) => d.name))
  const extra = Object.keys(form.customValues)
    .filter((n) => !known.has(n))
    .map((n): CustomAttributeDef => ({ name: n, displayName: n, dataType: 'string' }))
  const all = [...form.defs, ...extra]
  if (!all.length) return <p className={styles.empty}>No custom attributes are defined for articles.</p>
  return (
    <>
      {all.map((def) => {
        const values = form.customValues[def.name] ?? []
        return (
          <Field key={def.name} label={`${def.displayName}${def.isRequired ? ' *' : ''}`}>
            {form.canEdit && def.isEditable !== false ? (
              <CustomAttributeInput
                def={def}
                values={values}
                onChange={(v) => form.setCustomValue(def.name, v)}
              />
            ) : (
              <ReadOnly
                value={values
                  .map((x) => def.options?.find((o) => o.value === x)?.label ?? x)
                  .join(', ')}
              />
            )}
          </Field>
        )
      })}
    </>
  )
}

// ---- Questions ---------------------------------------------------------------

export function QuestionsSection({ form }: P) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const q = draft.trim()
    if (!q || form.questions.includes(q)) return
    form.setQuestions([...form.questions, q])
    setDraft('')
  }
  return (
    <>
      {form.questions.length ? (
        <ul className={styles.list}>
          {form.questions.map((q, i) => (
            <li key={`${q}-${i}`}>
              {form.canEdit ? (
                <input
                  className={styles.input}
                  value={q}
                  aria-label={`Question ${i + 1}`}
                  onChange={(e) =>
                    form.setQuestions(form.questions.map((x, j) => (j === i ? e.target.value : x)))
                  }
                />
              ) : (
                <span>{q}</span>
              )}
              {form.canEdit ? (
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Remove question ${q}`}
                  onClick={() => form.setQuestions(form.questions.filter((_, j) => j !== i))}
                >
                  ✕
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>No questions</p>
      )}
      {form.canEdit ? (
        <div className={styles.addRow}>
          <input
            className={styles.input}
            placeholder="Add a question readers might ask…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
          />
          <Button size="sm" disabled={!draft.trim()} onClick={add}>
            Add
          </Button>
        </div>
      ) : null}
    </>
  )
}

// ---- Topics ------------------------------------------------------------------

function TopicTreeRow({
  node,
  depth,
  selected,
  onToggle,
}: {
  node: TopicNode
  depth: number
  selected: Set<string>
  onToggle: (t: TopicRef, on: boolean) => void
}) {
  const getClient = useSessionStore((s) => s.getClient)
  const language = useConsoleStore((s) => s.language)
  const [open, setOpen] = useState(false)
  const [children, setChildren] = useState<TopicNode[] | null>(null)
  const hasChildren = (node.childCount ?? 0) > 0

  const expand = async () => {
    setOpen((v) => !v)
    if (children == null) {
      try {
        setChildren(await getClient().listTopics({ parentId: node.id }, language))
      } catch {
        setChildren([])
      }
    }
  }

  return (
    <>
      <div className={styles.treeRow} style={{ paddingLeft: `${0.3 + depth * 1.1}rem` }}>
        <button
          type="button"
          className={styles.treeChevron}
          aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
          disabled={!hasChildren}
          onClick={() => void expand()}
        >
          {hasChildren ? (open ? '▾' : '▸') : ''}
        </button>
        <label>
          <input
            type="checkbox"
            checked={selected.has(node.id)}
            onChange={(e) => onToggle({ id: node.id, name: node.name }, e.target.checked)}
          />
          {node.name}
        </label>
      </div>
      {open && children
        ? children.map((c) => (
            <TopicTreeRow key={c.id} node={c} depth={depth + 1} selected={selected} onToggle={onToggle} />
          ))
        : null}
    </>
  )
}

/** Lazy topic tree with checkboxes; returns the chosen topic list. */
export function TopicPickerModal({
  open,
  title,
  initial,
  onClose,
  onDone,
}: {
  open: boolean
  title: string
  initial: TopicRef[]
  onClose: () => void
  onDone: (topics: TopicRef[]) => void
}) {
  const getClient = useSessionStore((s) => s.getClient)
  const departmentId = useSessionStore((s) => s.user?.departmentId)
  const language = useConsoleStore((s) => s.language)
  const [roots, setRoots] = useState<TopicNode[] | null>(null)
  const [error, setError] = useState('')
  const [chosen, setChosen] = useState<TopicRef[]>(initial)

  useEffect(() => {
    if (!open) return
    setChosen(initial)
    setError('')
    if (roots) return
    getClient()
      .listTopics({ departmentId }, language)
      .then(setRoots)
      .catch((err) => {
        setRoots([])
        setError(err instanceof Error ? err.message : 'Could not load topics')
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const selected = new Set(chosen.map((t) => t.id))
  const toggle = (t: TopicRef, on: boolean) =>
    setChosen((prev) => (on ? [...prev.filter((x) => x.id !== t.id), t] : prev.filter((x) => x.id !== t.id)))

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onDone(chosen)
              onClose()
            }}
          >
            Done ({chosen.length})
          </Button>
        </>
      }
    >
      <div className={`${styles.tree} app-scroll`}>
        {roots == null ? <p className={styles.empty}>Loading topics…</p> : null}
        {error ? <p className={styles.error}>{error}</p> : null}
        {roots?.length === 0 && !error ? <p className={styles.empty}>No topics in this department.</p> : null}
        {roots?.map((t) => (
          <TopicTreeRow key={t.id} node={t} depth={0} selected={selected} onToggle={toggle} />
        ))}
      </div>
    </Modal>
  )
}

function ChipList({
  items,
  onRemove,
  empty,
}: {
  items: { id: string; name: string }[]
  onRemove?: (id: string) => void
  empty: string
}) {
  if (!items.length) return <p className={styles.empty}>{empty}</p>
  return (
    <div className={styles.chips}>
      {items.map((t) => (
        <span key={t.id} className={styles.chip}>
          {t.name}
          {onRemove ? (
            <button type="button" aria-label={`Remove ${t.name}`} onClick={() => onRemove(t.id)}>
              ✕
            </button>
          ) : null}
        </span>
      ))}
    </div>
  )
}

export function TopicsSection({ form }: P) {
  const [picking, setPicking] = useState(false)
  return (
    <>
      <ChipList
        items={form.topics}
        empty={form.extrasLoading ? 'Loading…' : 'Not in any topic'}
        onRemove={form.canEdit ? (id) => form.setTopics(form.topics.filter((t) => t.id !== id)) : undefined}
      />
      {form.canEdit ? (
        <Button size="sm" variant="ghost" onClick={() => setPicking(true)}>
          + Add topics
        </Button>
      ) : null}
      <TopicPickerModal
        open={picking}
        title="Article topics"
        initial={form.topics}
        onClose={() => setPicking(false)}
        onDone={form.setTopics}
      />
    </>
  )
}

// ---- Related articles --------------------------------------------------------

function ArticlePickerModal({
  open,
  excludeIds,
  onClose,
  onPick,
}: {
  open: boolean
  excludeIds: string[]
  onClose: () => void
  onPick: (a: ArticleSummary) => void
}) {
  const getClient = useSessionStore((s) => s.getClient)
  const language = useConsoleStore((s) => s.language)
  const folderArticles = useConsoleStore((s) => s.articles)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<ArticleSummary[]>([])
  const [searching, setSearching] = useState(false)
  const seq = useRef(0)

  useEffect(() => {
    if (!open) return
    const term = q.trim()
    if (!term) {
      setResults(folderArticles)
      return
    }
    const id = ++seq.current
    setSearching(true)
    const t = window.setTimeout(() => {
      getClient()
        .searchArticles(term, language)
        .then((r) => id === seq.current && setResults(r))
        .catch(() => id === seq.current && setResults([]))
        .finally(() => id === seq.current && setSearching(false))
    }, 280)
    return () => window.clearTimeout(t)
  }, [q, open, getClient, language, folderArticles])

  const shown = results.filter((a) => !excludeIds.includes(a.id))
  return (
    <Modal open={open} title="Add related articles" onClose={onClose}>
      <SearchInput
        autoFocus
        placeholder="Search articles by name…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search articles"
      />
      <div className={`${styles.pickList} app-scroll`}>
        {searching ? <p className={styles.empty}>Searching…</p> : null}
        {!searching && !shown.length ? (
          <p className={styles.empty}>
            {q.trim() ? 'No articles found.' : 'Type to search for articles to relate.'}
          </p>
        ) : null}
        {shown.map((a) => (
          <button key={a.id} type="button" className={styles.pickItem} onClick={() => onPick(a)}>
            <strong>{a.name}</strong>
            <span>
              {a.alternateId || a.id}
              {a.author ? ` · ${a.author}` : ''}
            </span>
          </button>
        ))}
      </div>
    </Modal>
  )
}

export function RelatedSection({ form }: P) {
  const [picking, setPicking] = useState(false)
  return (
    <>
      <ChipList
        items={form.related.map((a) => ({ id: a.id, name: a.name }))}
        empty={form.extrasLoading ? 'Loading…' : 'No related articles'}
        onRemove={form.canEdit ? (id) => form.setRelated(form.related.filter((a) => a.id !== id)) : undefined}
      />
      {form.canEdit ? (
        <Button size="sm" variant="ghost" onClick={() => setPicking(true)}>
          + Add related articles
        </Button>
      ) : null}
      <ArticlePickerModal
        open={picking}
        excludeIds={[form.articleDetail?.id ?? '', ...form.related.map((a) => a.id)]}
        onClose={() => setPicking(false)}
        onPick={(a) => form.setRelated([...form.related, a])}
      />
    </>
  )
}

// ---- Compliance --------------------------------------------------------------

export function ComplianceSection({ form }: P) {
  const current = form.policies.find((p) => p.id === form.compliance) ?? form.currentCompliance
  return (
    <Field label="Compliance Policy">
      {form.canEdit ? (
        <select
          className={styles.input}
          value={form.compliance}
          onChange={(e) => form.setCompliance(e.target.value)}
        >
          <option value="">None</option>
          {form.currentCompliance && !form.policies.some((p) => p.id === form.currentCompliance?.id) ? (
            <option value={form.currentCompliance.id}>{form.currentCompliance.name}</option>
          ) : null}
          {form.policies.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      ) : (
        <ReadOnly value={current?.name ?? (form.compliance ? form.compliance : 'None')} />
      )}
    </Field>
  )
}

// ---- Notes (apply immediately) -----------------------------------------------

export function NotesSection({ form }: P) {
  return (
    <>
      {form.notes.length ? (
        <ul className={styles.notes}>
          {form.notes.map((n) => (
            <li key={n.id}>
              <p>{n.content}</p>
              <span>
                {n.createdBy || 'Unknown user'}
                {n.createdDate ? ` · ${formatDate(n.createdDate)}` : ''}
              </span>
              {form.canEdit ? (
                <button
                  type="button"
                  className={styles.remove}
                  aria-label="Delete note"
                  disabled={form.busy}
                  onClick={() => form.deleteNote(n.id)}
                >
                  ✕
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>{form.extrasLoading ? 'Loading…' : 'No notes'}</p>
      )}
      {form.canEdit ? (
        <div className={styles.addCol}>
          <textarea
            className={clsx(styles.input, styles.textarea)}
            placeholder="Add an internal note for authors…"
            value={form.noteDraft}
            onChange={(e) => form.setNoteDraft(e.target.value)}
          />
          <Button size="sm" disabled={!form.noteDraft.trim() || form.busy} onClick={form.addNote}>
            Add note
          </Button>
        </div>
      ) : null}
    </>
  )
}

// ---- Attachments (apply immediately) -----------------------------------------

export function AttachmentsSection({ form }: P) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      {form.attachments.length ? (
        <ul className={styles.list}>
          {form.attachments.map((a) => (
            <li key={a.id}>
              <span className={styles.attach}>
                <strong>{a.name}</strong>
                <span>
                  {a.contentType || 'file'}
                  {a.size ? ` · ${Math.max(1, Math.round(a.size / 1024))} KB` : ''}
                </span>
              </span>
              {form.canEdit ? (
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Remove ${a.name}`}
                  disabled={form.busy}
                  onClick={() => form.removeAttachment(a.id)}
                >
                  ✕
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>{form.extrasLoading ? 'Loading…' : 'No attachments'}</p>
      )}
      {form.canEdit ? (
        <>
          <input
            ref={inputRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) form.uploadFiles(e.target.files)
              e.target.value = ''
            }}
          />
          <Button size="sm" variant="ghost" disabled={form.busy} onClick={() => inputRef.current?.click()}>
            + Upload files
          </Button>
        </>
      ) : null}
    </>
  )
}

/** Sticky footer: Save / Discard for drafted changes. */
export function SaveBar({ form, className }: P & { className?: string }) {
  if (!form.canEdit) return null
  return (
    <div className={clsx(styles.saveBar, className)}>
      <span className={styles.saveNote}>{form.dirty ? 'Unsaved property changes' : 'All properties saved'}</span>
      <Button variant="ghost" size="sm" disabled={!form.dirty || form.saving} onClick={form.resetDraft}>
        Discard
      </Button>
      <Button variant="primary" size="sm" disabled={!form.dirty || form.saving} onClick={() => void form.saveMeta()}>
        {form.saving ? 'Saving…' : 'Save properties'}
      </Button>
    </div>
  )
}
