import { useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/common/EmptyState'
import { Modal } from '@/components/common/Modal'
import {
  IconChevronDown,
  IconChevronUp,
  IconChevronsDown,
  IconChevronsUp,
  IconClock,
  IconClose,
  IconSliders,
  IconTranslate,
  IconUser,
} from '@/components/common/ProIcons'
import { useSessionStore } from '@/store/sessionStore'
import { formatDate, formatShortDate, statusLabel } from '@/utils/format'
import { usePropertiesForm } from './usePropertiesForm'
import {
  AiSection,
  AttachmentsSection,
  ComplianceSection,
  CustomAttributesSection,
  DatesSection,
  GeneralSection,
  NotesSection,
  QuestionsSection,
  RelatedSection,
  SaveBar,
  TopicsSection,
  TypeSection,
} from './PropertySections'
import styles from './ProPropertiesPanel.module.css'

type SectionId =
  | 'general'
  | 'dates'
  | 'type'
  | 'ai'
  | 'custom'
  | 'questions'
  | 'notes'
  | 'related'
  | 'topics'
  | 'attachments'
  | 'compliance'
  | 'versions'

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'dates', label: 'Publishing Dates' },
  { id: 'type', label: 'Article Type' },
  { id: 'ai', label: 'AI' },
  { id: 'custom', label: 'Custom Attributes' },
  { id: 'questions', label: 'Questions' },
  { id: 'notes', label: 'Notes' },
  { id: 'related', label: 'Related Articles' },
  { id: 'topics', label: 'Topics' },
  { id: 'attachments', label: 'Attachments' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'versions', label: 'Version History' },
]

const DEFAULT_OPEN: SectionId[] = ['general', 'dates', 'type', 'ai']

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <div className={styles.fieldLabel}>{label}</div>
      <div className={styles.fieldValue}>{children}</div>
    </div>
  )
}

/** Pro UI properties: summary card plus collapsible section cards. */
export function ProPropertiesPanel({ onClose }: { onClose: () => void }) {
  const form = usePropertiesForm()
  const { articleDetail, language, canEdit } = form
  const user = useSessionStore((s) => s.user)
  const [open, setOpen] = useState<Set<SectionId>>(() => new Set(DEFAULT_OPEN))
  const [expanded, setExpanded] = useState(false)
  const [hideEmpty, setHideEmpty] = useState(false)
  const [versionsOpen, setVersionsOpen] = useState(false)

  const allOpen = open.size === SECTIONS.length
  const toggle = (id: SectionId) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const header = (
    <div className={styles.header}>
      <h2 className={styles.title}>Properties</h2>
      <button
        type="button"
        className={clsx(styles.iconBtn, hideEmpty && styles.iconBtnOn)}
        title={hideEmpty ? 'Show all sections' : 'Hide empty sections'}
        aria-label={hideEmpty ? 'Show all sections' : 'Hide empty sections'}
        aria-pressed={hideEmpty}
        onClick={() => setHideEmpty((v) => !v)}
      >
        <IconSliders />
      </button>
      <button
        type="button"
        className={styles.iconBtn}
        title={allOpen ? 'Collapse all sections' : 'Expand all sections'}
        aria-label={allOpen ? 'Collapse all sections' : 'Expand all sections'}
        onClick={() => setOpen(allOpen ? new Set() : new Set(SECTIONS.map((s) => s.id)))}
      >
        {allOpen ? <IconChevronsUp /> : <IconChevronsDown />}
      </button>
      <button
        type="button"
        className={styles.iconBtn}
        title="Close properties"
        aria-label="Close properties"
        onClick={onClose}
      >
        <IconClose />
      </button>
    </div>
  )

  if (!articleDetail) {
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          {header}
          <EmptyState title="No selection" body="Select an article to view its properties." />
        </div>
      </div>
    )
  }

  const languageLabel =
    user?.languages?.find((l) => l.code === (articleDetail.language || language))?.label ||
    articleDetail.language ||
    language
  const author = articleDetail.author || articleDetail.createdBy || '—'

  const isEmpty: Record<SectionId, boolean> = {
    general: !canEdit && !form.description && !form.keywords && !form.summary,
    dates: !canEdit && !articleDetail.availableDate && !articleDetail.publishDate && !articleDetail.expiryDate,
    type: false,
    ai: false,
    custom: !canEdit && !Object.values(form.customValues).some((v) => v.length),
    questions: !canEdit && !form.questions.length,
    notes: !canEdit && !form.notes.length,
    related: !canEdit && !form.related.length,
    topics: !canEdit && !form.topics.length,
    attachments: !canEdit && !form.attachments.length,
    compliance: !canEdit && !form.compliance,
    versions: false,
  }

  const body = (id: SectionId): ReactNode => {
    switch (id) {
      case 'general':
        return <GeneralSection form={form} />
      case 'dates':
        return (
          <>
            <DatesSection form={form} />
            {articleDetail.publishDate ? (
              <Field label="Publish Date">{formatShortDate(articleDetail.publishDate, true)}</Field>
            ) : null}
          </>
        )
      case 'type':
        return <TypeSection form={form} />
      case 'ai':
        return <AiSection form={form} />
      case 'custom':
        return <CustomAttributesSection form={form} />
      case 'questions':
        return <QuestionsSection form={form} />
      case 'notes':
        return <NotesSection form={form} />
      case 'related':
        return <RelatedSection form={form} />
      case 'topics':
        return <TopicsSection form={form} />
      case 'attachments':
        return <AttachmentsSection form={form} />
      case 'compliance':
        return <ComplianceSection form={form} />
      case 'versions':
        return (
          <div className={styles.versionRow}>
            <Field label="Current Version">{articleDetail.version ?? '—'}</Field>
            <Button variant="ghost" size="sm" onClick={() => setVersionsOpen(true)}>
              View all
            </Button>
          </div>
        )
    }
  }

  return (
    <div className={`${styles.wrap} app-scroll`}>
      <div className={styles.card}>
        {header}
        <div className={styles.summary}>
          <div className={styles.summaryRow}>
            <IconUser /> {author}
          </div>
          <div className={styles.summaryRow}>
            <IconClock /> {formatShortDate(articleDetail.lastModifiedDate, true)}
          </div>
          <div className={styles.summaryRow}>
            <IconTranslate size={15} /> {languageLabel}
          </div>
          {expanded ? (
            <div className={styles.more}>
              <Field label="Status">{statusLabel(articleDetail.status)}</Field>
              <Field label="Article ID">{articleDetail.id}</Field>
              <Field label="Alternate ID">{articleDetail.alternateId || '—'}</Field>
              <Field label="Created">
                {formatDate(articleDetail.createdDate)}
                {articleDetail.createdBy ? ` · ${articleDetail.createdBy}` : ''}
              </Field>
              <Field label="Last Modified">
                {formatDate(articleDetail.lastModifiedDate)}
                {articleDetail.lastModifiedBy ? ` · ${articleDetail.lastModifiedBy}` : ''}
              </Field>
              {articleDetail.workflow ? (
                <Field label="Workflow">
                  {articleDetail.workflow}
                  {articleDetail.reviewStage ? ` · ${articleDetail.reviewStage}` : ''}
                </Field>
              ) : null}
              {articleDetail.checkedOut ? (
                <Field label="Checked Out By">{articleDetail.checkedOutBy || '—'}</Field>
              ) : null}
            </div>
          ) : null}
          <button
            type="button"
            className={styles.expandBtn}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? 'Collapse' : 'Expand'}
            {expanded ? <IconChevronUp /> : <IconChevronDown />}
          </button>
        </div>
        {!canEdit ? (
          <p className={styles.readOnly}>
            {articleDetail.checkedOut
              ? `Read-only — checked out by ${articleDetail.checkedOutBy || 'another user'}.`
              : 'Click Edit to check out the article and change its properties.'}
          </p>
        ) : null}
      </div>

      {SECTIONS.filter((s) => !(hideEmpty && isEmpty[s.id])).map((s) => {
        const isOpen = open.has(s.id)
        return (
          <section key={s.id} className={styles.card}>
            <button
              type="button"
              className={styles.sectionHead}
              aria-expanded={isOpen}
              onClick={() => toggle(s.id)}
            >
              <span>{s.label}</span>
              {isOpen ? <IconChevronUp /> : null}
            </button>
            {isOpen ? <div className={styles.sectionBody}>{body(s.id)}</div> : null}
          </section>
        )
      })}

      <SaveBar form={form} className={styles.saveBar} />

      <Modal open={versionsOpen} title="Version history" onClose={() => setVersionsOpen(false)}>
        {articleDetail.versions?.length ? (
          articleDetail.versions.map((v) => (
            <div key={v.id} className={styles.version}>
              <strong>v{v.versionNumber ?? v.id}</strong>
              <div style={{ color: 'var(--eg-muted)' }}>
                {formatDate(v.createdDate)}
                {v.createdBy ? ` · ${v.createdBy}` : ''}
                {v.isPublished ? ' · Published' : ''}
              </div>
            </div>
          ))
        ) : (
          <p style={{ color: 'var(--eg-muted)' }}>No version records available.</p>
        )}
      </Modal>
    </div>
  )
}
