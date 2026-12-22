import { useMemo, useState } from 'react'
import clsx from 'clsx'
import { StageBadge } from '@/components/workflow/WorkflowStages'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/common/EmptyState'
import { SearchInput } from '@/components/common/SearchInput'
import { SkeletonList } from '@/components/common/Skeleton'
import listStyles from '@/components/articles/ArticleList.module.css'
import treeStyles from '@/components/folders/FolderTree.module.css'
import { formatRelative, formatShortDate, statusLabel } from '@/utils/format'
import type { ArticleStatus, ArticleSummary } from '@/types'
import { useUiStore } from '@/store/uiStore'
import { useSessionStore } from '@/store/sessionStore'
import { IconChevronLeft, IconPlus, IconRefresh } from '@/components/common/ProIcons'
import { ProArticleIcons } from '@/components/articles/ProArticleIcons'

function statusClass(status: ArticleStatus) {
  switch (status) {
    case 'live':
      return listStyles.live
    case 'draft':
      return listStyles.draft
    case 'pending':
      return listStyles.pending
    case 'retired':
      return listStyles.retired
    default:
      return undefined
  }
}

type Props = {
  title: string
  articles: ArticleSummary[]
  loading: boolean
  selectedId: string | null
  onOpen: (article: ArticleSummary) => void
  onRefresh?: () => void
  onCreateArticle?: () => void
  /** My Work: badge = workflow stage (not Draft/Live), plus the workflow name. */
  showWorkflow?: boolean
  emptyTitle: string
  emptyBody?: string
}

/** Read-only article list for My Work and Quick Access Lists. */
export function WorkArticleList({
  title,
  articles,
  loading,
  selectedId,
  onOpen,
  onRefresh,
  onCreateArticle,
  showWorkflow,
  emptyTitle,
  emptyBody,
}: Props) {
  const [filter, setFilter] = useState('')
  const proMode = useUiStore((s) => s.proMode)
  const setArticlesCollapsed = useUiStore((s) => s.setArticlesCollapsed)
  const user = useSessionStore((s) => s.user)
  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return articles
    return articles.filter((a) =>
      [a.name, a.id, a.alternateId, a.reviewStage, a.workflow, a.author]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    )
  }, [articles, filter])

  return (
    <div className={listStyles.panel}>
      {proMode ? (
        <>
          <div className={listStyles.proHead}>
            <h2 className={listStyles.proTitle}>
              {title} <span className={listStyles.count}>{articles.length}</span>
            </h2>
            {onRefresh ? (
              <button
                type="button"
                className={listStyles.proIconBtn}
                title="Refresh"
                aria-label="Refresh"
                disabled={loading}
                onClick={onRefresh}
              >
                <IconRefresh />
              </button>
            ) : null}
            <button
              type="button"
              className={listStyles.proIconBtn}
              title="Collapse articles"
              aria-label="Collapse articles"
              onClick={() => setArticlesCollapsed(true)}
            >
              <IconChevronLeft size={15} />
            </button>
          </div>
          {onCreateArticle ? (
            <div className={listStyles.proSubhead}>
              <button
                type="button"
                className={listStyles.proAdd}
                title="New article"
                aria-label="New article"
                onClick={onCreateArticle}
              >
                <IconPlus size={15} />
              </button>
            </div>
          ) : null}
        </>
      ) : (
      <div className={listStyles.toolbar}>
        <span className={listStyles.title}>
          {title} <span className={listStyles.count}>{articles.length}</span>
        </span>
        {onRefresh ? (
          <Button variant="ghost" size="sm" icon title="Refresh" disabled={loading} onClick={onRefresh}>
            ↻
          </Button>
        ) : null}
        {onCreateArticle ? (
          <Button variant="ghost" size="sm" icon title="New article" onClick={onCreateArticle}>
            +
          </Button>
        ) : null}
      </div>
      )}
      <div className={treeStyles.search}>
        <SearchInput
          placeholder="Filter…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label={`Filter ${title}`}
        />
      </div>
      <div className={`${listStyles.list} app-scroll`} role="listbox" aria-label={title}>
        {loading && articles.length === 0 ? (
          <SkeletonList rows={6} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={articles.length === 0 ? emptyTitle : 'No matches'}
            body={articles.length === 0 ? emptyBody : 'Try a different filter.'}
          />
        ) : (
          visible.map((article) => (
            <button
              key={article.id}
              type="button"
              role="option"
              aria-selected={selectedId === article.id}
              className={clsx(
                listStyles.item,
                selectedId === article.id && listStyles.itemSelected,
                proMode && selectedId === article.id && listStyles.itemPrimary,
              )}
              onClick={() => onOpen(article)}
            >
              {proMode ? (
                <div className={listStyles.proRow}>
                  <p className={listStyles.proName}>{article.name}</p>
                  <div className={listStyles.proLine}>
                    <span>
                      {article.alternateId || article.id}
                      {showWorkflow && article.reviewStage ? ` · ${article.reviewStage}` : ''}
                    </span>
                    <ProArticleIcons article={article} user={user} />
                  </div>
                  <div className={listStyles.proLine}>
                    <span>{article.author || article.createdBy || '—'}</span>
                    <span>{formatShortDate(article.lastModifiedDate)}</span>
                  </div>
                </div>
              ) : (
              <div className={listStyles.itemBody}>
                <p className={listStyles.itemName}>{article.name}</p>
                <div className={listStyles.meta}>
                  {showWorkflow ? (
                    // The workflow stage is the meaningful state in My Work.
                    <StageBadge
                      stageName={article.reviewStage}
                      stageId={article.reviewStageId}
                      workflowId={article.workflowId}
                      workflowName={article.workflow}
                      articleName={article.name}
                      fallbackLabel={statusLabel(article.status)}
                    />
                  ) : (
                    <span className={clsx(listStyles.pill, statusClass(article.status))}>
                      {statusLabel(article.status)}
                    </span>
                  )}
                  <ProArticleIcons article={article} user={user} />
                  {showWorkflow && article.workflow ? <span>{article.workflow}</span> : null}
                  <span>ID {article.alternateId || article.id}</span>
                  {article.articleType ? <span>{article.articleType}</span> : null}
                  <span>{formatRelative(article.lastModifiedDate)}</span>
                </div>
              </div>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  )
}
