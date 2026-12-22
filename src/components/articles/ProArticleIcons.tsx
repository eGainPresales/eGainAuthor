import clsx from 'clsx'
import { isCheckedOutByUser } from '@/api/mappers'
import { IconCheck, IconExpired, IconLockSolid, IconReviewer } from '@/components/common/ProIcons'
import type { ArticleSummary, UserProfile } from '@/types'
import styles from './ArticleList.module.css'

/**
 * Row status icons (both views): workflow, lock when checked out, a check
 * when a published version is live — or the expired icon instead of the
 * check when that version has expired.
 */
export function ProArticleIcons({
  article,
  user,
}: {
  article: ArticleSummary
  user?: UserProfile | null
}) {
  const stage = article.reviewStage?.trim()
  const inWorkflow = Boolean(
    article.inReview || (stage && stage.toLowerCase() !== 'published' && stage.toLowerCase() !== 'draft'),
  )
  const mine = isCheckedOutByUser(article, user)
  const live = Boolean(article.publishedVersionLive || article.status === 'live')
  const lockTitle = mine
    ? 'Checked out by you'
    : `Checked out by ${article.checkedOutBy || 'another user'}`
  const newerWork = article.checkedOut
    ? ' A newer version is checked out.'
    : inWorkflow
      ? ` A newer version is in ${stage || 'review'}.`
      : article.status === 'draft'
        ? ' A newer draft exists.'
        : ''

  return (
    <span className={styles.proIcons}>
      {inWorkflow ? (
        <span title={`In workflow: ${stage || 'review'}${article.workflow ? ` (${article.workflow})` : ''}`}>
          <IconReviewer />
        </span>
      ) : null}
      {article.checkedOut ? (
        <span className={clsx(!mine && styles.iconOther)} title={lockTitle} aria-label={lockTitle} role="img">
          <IconLockSolid />
        </span>
      ) : null}
      {article.expired ? (
        <span className={styles.iconExpired} title="Expired" aria-label="Expired" role="img">
          <IconExpired />
        </span>
      ) : live ? (
        <span
          className={styles.iconLive}
          title={`Live: a published version is available to readers.${newerWork}`}
          aria-label="Live"
          role="img"
        >
          <IconCheck />
        </span>
      ) : null}
    </span>
  )
}
