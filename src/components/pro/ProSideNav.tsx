import type { ReactNode } from 'react'
import clsx from 'clsx'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  IconArticle,
  IconArticleTypes,
  IconCaseBase,
  IconChevronLeft,
  IconChevronRight,
  IconGlobe,
  IconIntelligence,
  IconList,
  IconMyWork,
  IconOrchestration,
  IconShield,
  IconThemes,
  IconTopics,
  IconWorkflow,
} from '@/components/common/ProIcons'
import { useConsoleStore } from '@/store/consoleStore'
import { useToastStore } from '@/store/toastStore'
import { useUiStore } from '@/store/uiStore'
import {
  folderPath,
  myWorkPath,
  portalPath,
  quickListPath,
  sectionForPath,
  type AppSection,
} from '@/utils/deepLinks'
import styles from './ProSideNav.module.css'

type Item = { id: string; label: string; icon: ReactNode; section?: AppSection }
type Group = { id: string; label: string; items: Item[]; bottom?: boolean }

const GROUPS: Group[] = [
  {
    id: 'authoring',
    label: 'Authoring',
    items: [
      { id: 'mywork', label: 'My Work', icon: <IconMyWork />, section: 'mywork' },
      { id: 'lists', label: 'Quick Access Lists', icon: <IconList />, section: 'lists' },
      { id: 'articles', label: 'Articles', icon: <IconArticle />, section: 'articles' },
      { id: 'casebases', label: 'Case Bases', icon: <IconCaseBase /> },
    ],
  },
  {
    id: 'management',
    label: 'Management',
    items: [
      { id: 'types', label: 'Article Types', icon: <IconArticleTypes /> },
      { id: 'compliance', label: 'Compliance Policies', icon: <IconShield /> },
      { id: 'workflows', label: 'Workflows', icon: <IconWorkflow /> },
      { id: 'intelligence', label: 'Intelligence', icon: <IconIntelligence /> },
    ],
  },
  {
    id: 'publishing',
    label: 'Publishing',
    items: [
      { id: 'topics', label: 'Topics', icon: <IconTopics /> },
      { id: 'portals', label: 'Portals', icon: <IconGlobe />, section: 'portals' },
      { id: 'themes', label: 'Themes', icon: <IconThemes /> },
    ],
  },
  {
    id: 'sourcing',
    label: 'Sourcing',
    bottom: true,
    items: [{ id: 'orchestration', label: 'Orchestration', icon: <IconOrchestration /> }],
  },
]

/** Pro UI left navigation rail (Authoring / Management / Publishing / Sourcing). */
export function ProSideNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const section = sectionForPath(location.pathname)
  const selectedFolderId = useConsoleStore((s) => s.selectedFolderId)
  const pushToast = useToastStore((s) => s.push)
  const collapsed = useUiStore((s) => s.navCollapsed)
  const setCollapsed = useUiStore((s) => s.setNavCollapsed)

  const go = (item: Item) => {
    if (item.section === 'mywork') navigate(myWorkPath('articles'))
    else if (item.section === 'lists') navigate(quickListPath())
    else if (item.section === 'portals') navigate(portalPath())
    else if (item.section === 'articles')
      navigate(selectedFolderId ? folderPath(selectedFolderId) : '/')
    else
      pushToast({
        type: 'info',
        message: `${item.label} is managed in the eGain Knowledge Hub console`,
      })
  }

  const renderGroup = (g: Group) => (
    <div key={g.id} className={clsx(styles.group, g.bottom && styles.bottom)}>
      <div className={styles.groupLabel}>{collapsed ? <span className={styles.rule} /> : g.label}</div>
      {g.items.map((item) => {
        const active = Boolean(item.section && item.section === section)
        return (
          <button
            key={item.id}
            type="button"
            className={clsx(styles.item, active && styles.active, !item.section && styles.external)}
            aria-current={active ? 'page' : undefined}
            title={collapsed ? item.label : undefined}
            onClick={() => go(item)}
          >
            <span className={styles.icon}>{item.icon}</span>
            {collapsed ? null : <span className={styles.label}>{item.label}</span>}
          </button>
        )
      })}
    </div>
  )

  return (
    <nav className={clsx(styles.nav, collapsed && styles.collapsed)} aria-label="Knowledge Hub">
      <div className={`${styles.scroll} app-scroll`}>
        {GROUPS.filter((g) => !g.bottom).map(renderGroup)}
        <div className={styles.spacer} />
        {GROUPS.filter((g) => g.bottom).map(renderGroup)}
      </div>
      <button
        type="button"
        className={styles.collapseBtn}
        aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
        title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? <IconChevronRight size={16} /> : <IconChevronLeft size={16} />}
      </button>
    </nav>
  )
}
