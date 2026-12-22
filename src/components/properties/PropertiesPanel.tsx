import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/common/EmptyState'
import { Modal } from '@/components/common/Modal'
import { formatDate, statusLabel } from '@/utils/format'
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
import styles from './PropertiesPanel.module.css'

/** Form body for the article properties popup (no chrome — Modal supplies it). */
export function PropertiesPanel() {
  const form = usePropertiesForm()
  const { articleDetail, language, canEdit } = form
  const [versionsOpen, setVersionsOpen] = useState(false)

  if (!articleDetail) {
    return (
      <EmptyState title="No selection" body="Select an article to view metadata." />
    )
  }

  return (
    <div className={styles.dialogBody}>
      {!canEdit ? (
        <p className={styles.value} style={{ marginTop: 0 }}>
          {articleDetail.checkedOut
            ? `Read-only — checked out by ${articleDetail.checkedOutBy || 'another user'}. Only that user can edit until they check in.`
            : 'Checkout the article (yourself) to edit properties.'}
        </p>
      ) : null}
      <section>
        <h3 className={styles.sectionTitle}>Overview</h3>
        <div className={styles.row}>
          <span className={styles.label}>Status</span>
          <span className={styles.value}>{statusLabel(articleDetail.status)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Article ID</span>
          <span className={styles.value}>{articleDetail.id}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Alternate ID</span>
          <span className={styles.value}>{articleDetail.alternateId || '—'}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Created</span>
          <span className={styles.value}>
            {formatDate(articleDetail.createdDate)}
            {articleDetail.createdBy ? ` · ${articleDetail.createdBy}` : ''}
          </span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Last modified</span>
          <span className={styles.value}>
            {formatDate(articleDetail.lastModifiedDate)}
            {articleDetail.lastModifiedBy ? ` · ${articleDetail.lastModifiedBy}` : ''}
          </span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Publish date</span>
          <span className={styles.value}>{formatDate(articleDetail.publishDate)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Language</span>
          <span className={styles.value}>{articleDetail.language || language}</span>
        </div>
      </section>

      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>General</h3>
        <GeneralSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Publishing dates</h3>
        <DatesSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Article type</h3>
        <TypeSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>AI settings</h3>
        <AiSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Custom attributes</h3>
        <CustomAttributesSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Questions</h3>
        <QuestionsSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Topics</h3>
        <TopicsSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Related articles</h3>
        <RelatedSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Compliance</h3>
        <ComplianceSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Notes</h3>
        <NotesSection form={form} />
      </section>
      <section className={styles.field}>
        <h3 className={styles.sectionTitle}>Attachments</h3>
        <AttachmentsSection form={form} />
      </section>

      <section>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h3 className={styles.sectionTitle} style={{ margin: 0 }}>
            Version history
          </h3>
          <Button variant="ghost" size="sm" onClick={() => setVersionsOpen(true)}>
            View
          </Button>
        </div>
        <span className={styles.value}>
          Current version: {articleDetail.version ?? '—'}
        </span>
      </section>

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
      <SaveBar form={form} />
    </div>
  )
}
