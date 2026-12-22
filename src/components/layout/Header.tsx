import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { SearchInput } from '@/components/common/SearchInput'
import { useConsoleStore } from '@/store/consoleStore'
import { useSessionStore } from '@/store/sessionStore'
import { useToastStore } from '@/store/toastStore'
import {
  articlePath,
  folderPath,
  myWorkPath,
  quickListPath,
  portalPath,
  sectionForPath,
  type AppSection,
} from '@/utils/deepLinks'
import { initials } from '@/utils/format'
import { useUiStore } from '@/store/uiStore'
import { ProToggle } from '@/components/layout/ProToggle'
import {
  IconBell,
  IconChevronDown,
  IconHelp,
  IconPlus,
  IconSearch,
  IconTranslate,
} from '@/components/common/ProIcons'
import styles from './Header.module.css'

type Props = {
  onCreateArticle: () => void
}

const SECTIONS: { id: AppSection; label: string; hint: string }[] = [
  { id: 'articles', label: 'Articles', hint: 'Browse folders and edit articles' },
  { id: 'mywork', label: 'My Work', hint: 'Articles and suggestions waiting for your review' },
  { id: 'lists', label: 'Quick Access Lists', hint: 'Curated lists of articles' },
  { id: 'portals', label: 'Portals', hint: 'Create and edit self-service portals' },
]

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none">
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function Header({ onCreateArticle }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  const section = sectionForPath(location.pathname)
  const selectedFolderId = useConsoleStore((s) => s.selectedFolderId)
  const [appMenuOpen, setAppMenuOpen] = useState(false)
  const appMenuRef = useRef<HTMLDivElement>(null)
  const { user, demoMode, serverUrl, logout } = useSessionStore()
  const {
    language,
    setLanguage,
    globalSearch,
    setGlobalSearch,
    runGlobalSearch,
    searchResults,
    searching,
  } = useConsoleStore()
  const pushToast = useToastStore((s) => s.push)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const proMode = useUiStore((s) => s.proMode)
  const [proSearchOpen, setProSearchOpen] = useState(false)
  const [createMenuOpen, setCreateMenuOpen] = useState(false)
  const createMenuRef = useRef<HTMLDivElement>(null)
  const proSearchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
      if (!appMenuRef.current?.contains(e.target as Node)) setAppMenuOpen(false)
      if (!createMenuRef.current?.contains(e.target as Node)) setCreateMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (globalSearch.trim()) {
        void runGlobalSearch()
        setSearchOpen(true)
      } else {
        setSearchOpen(false)
      }
    }, 280)
    return () => window.clearTimeout(t)
  }, [globalSearch, runGlobalSearch])

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.userName ||
    'User'

  const goToSection = (id: AppSection) => {
    setAppMenuOpen(false)
    if (id === 'mywork') navigate(myWorkPath('articles'))
    else if (id === 'lists') navigate(quickListPath())
    else if (id === 'portals') navigate(portalPath())
    else navigate(selectedFolderId ? folderPath(selectedFolderId) : '/')
  }

  const languageOptions = (
    user?.languages && user.languages.length > 0
      ? user.languages
      : [
          { code: 'en-us', label: 'English (US)' },
          { code: 'en-gb', label: 'English (UK)' },
          { code: 'es-es', label: 'Spanish' },
          { code: 'fr-fr', label: 'French' },
          { code: 'de-de', label: 'German' },
        ]
  ).map((l) => (
    <option key={l.code} value={l.code}>
      {l.label}
    </option>
  ))

  const searchResultsEl = (
    <>
      {searchOpen && (searchResults.length > 0 || searching) ? (
        <div className={styles.searchResults} role="listbox">
          {searching ? (
            <div style={{ padding: '0.85rem', color: 'var(--eg-muted)' }}>Searching…</div>
          ) : (
            searchResults.map((a) => (
              <button
                key={a.id}
                type="button"
                className={styles.searchItem}
                onClick={() => {
                  if (a.folderId) {
                    navigate(articlePath(a.folderId, a.id))
                  }
                  setSearchOpen(false)
                  setGlobalSearch('')
                }}
              >
                <strong>{a.name}</strong>
                <span>
                  {a.id} · {a.status}
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </>
  )

  const userMenuItems = (
    <div className={styles.menu} role="menu">
      <div style={{ padding: '0.45rem 0.65rem', fontSize: '0.8rem' }}>
        <strong>{displayName}</strong>
        <div style={{ color: 'var(--eg-muted)', wordBreak: 'break-all' }}>
          {demoMode ? 'demo://local' : serverUrl}
        </div>
      </div>
      <button
        type="button"
        role="menuitem"
        onClick={async () => {
          setMenuOpen(false)
          await logout()
          // Force a clean login URL (no next=) after auth is cleared.
          navigate('/login', { replace: true })
          pushToast({ type: 'info', message: 'Signed out' })
        }}
      >
        Log out
      </button>
    </div>
  )

  if (proMode) {
    const firstName = user?.firstName || displayName.split(' ')[0]
    return (
      <header className={`${styles.header} ${styles.proHeader}`}>
        <div className={styles.brand}>
          <img
            className={styles.logoImg}
            src={`${import.meta.env.BASE_URL}egain-logo.png`}
            alt="eGain"
            height={28}
          />
          <span className={styles.divider} aria-hidden />
          <span className={styles.proProduct}>AI Knowledge Hub</span>
        </div>

        <div className={styles.proActions}>
          <div className={styles.proSearch} data-open={proSearchOpen || globalSearch ? '' : undefined}>
            <button
              type="button"
              className={styles.proIconBtn}
              aria-label="Search articles"
              title="Search articles"
              onClick={() => {
                setProSearchOpen(true)
                window.setTimeout(() => proSearchRef.current?.focus(), 0)
              }}
            >
              <IconSearch size={20} />
            </button>
            {proSearchOpen || globalSearch ? (
              <input
                ref={proSearchRef}
                className={styles.proSearchInput}
                type="search"
                placeholder="Search articles…"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => searchResults.length && setSearchOpen(true)}
                onBlur={() => {
                  if (!globalSearch) setProSearchOpen(false)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setGlobalSearch('')
                    setProSearchOpen(false)
                  }
                }}
                aria-label="Search articles"
              />
            ) : null}
          </div>

          <span className={styles.proSep} aria-hidden />

          <div className={styles.proDept} title="Department (from your user profile)">
            <span className={styles.proDeptLabel}>Department</span>
            <span className={styles.proDeptValue}>
              {user?.department || (demoMode ? 'Demo Department' : '—')}
              <IconChevronDown size={14} />
            </span>
          </div>

          <div className={styles.proSplit} ref={createMenuRef}>
            <button type="button" className={styles.proSplitMain} onClick={onCreateArticle}>
              <IconPlus size={14} /> Article
            </button>
            <button
              type="button"
              className={styles.proSplitCaret}
              aria-label="More create options"
              aria-haspopup="menu"
              aria-expanded={createMenuOpen}
              onClick={() => setCreateMenuOpen((v) => !v)}
            >
              <IconChevronDown size={14} />
            </button>
            {createMenuOpen ? (
              <div className={styles.menu} role="menu">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setCreateMenuOpen(false)
                    onCreateArticle()
                  }}
                >
                  New article…
                </button>
              </div>
            ) : null}
          </div>

          <label className={styles.proLang} title="Knowledge base language">
            <IconTranslate size={18} />
            <span>KB:</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Knowledge base language"
            >
              {languageOptions}
            </select>
          </label>

          <button
            type="button"
            className={styles.proIconBtn}
            aria-label="Notifications"
            title="Notifications"
            onClick={() => pushToast({ type: 'info', message: 'No new notifications' })}
          >
            <IconBell size={20} />
          </button>
          <button
            type="button"
            className={styles.proIconBtn}
            aria-label="Help"
            title="Help"
            onClick={() =>
              pushToast({
                type: 'info',
                message: 'Tip: right-click folders and articles for Cut / Copy / Paste / Move',
              })
            }
          >
            <IconHelp size={20} />
          </button>

          <div className={styles.userMenu} ref={menuRef}>
            <button
              type="button"
              className={styles.proUser}
              aria-label="User menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span className={styles.avatar}>{initials(displayName)}</span>
              <span className={styles.proUserName}>{firstName}</span>
              <IconChevronDown size={14} />
            </button>
            {menuOpen ? userMenuItems : null}
          </div>

          {demoMode ? <span className={styles.badge}>Demo</span> : null}
          <ProToggle />
        </div>

        {searchResultsEl}
      </header>
    )
  }

  return (
    <header className={styles.header}>
      <div className={styles.appMenu} ref={appMenuRef}>
        <Button
          variant="ghost"
          icon
          aria-label="Switch section"
          aria-haspopup="menu"
          aria-expanded={appMenuOpen}
          title="Switch between Articles, My Work and Quick Access Lists"
          onClick={() => setAppMenuOpen((v) => !v)}
        >
          <MenuIcon />
        </Button>
        {appMenuOpen ? (
          <div className={`${styles.menu} ${styles.appMenuList}`} role="menu">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="menuitemradio"
                aria-checked={section === s.id}
                className={section === s.id ? styles.menuItemActive : undefined}
                onClick={() => goToSection(s.id)}
              >
                <span className={styles.menuCheck} aria-hidden>
                  {section === s.id ? '✓' : ''}
                </span>
                <span>
                  <strong className={styles.menuLabel}>{s.label}</strong>
                  <span className={styles.menuHint}>{s.hint}</span>
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className={styles.brand}>
        <img
          className={styles.logoImg}
          src={`${import.meta.env.BASE_URL}egain-logo.png`}
          alt="eGain"
          height={28}
        />
        <span className={styles.divider} aria-hidden />
        <span className={styles.product}>
          Author
          {section !== 'articles' ? (
            <span className={styles.sectionName}>
              {' · '}
              {SECTIONS.find((x) => x.id === section)?.label}
            </span>
          ) : null}
        </span>
      </div>

      <div className={styles.search}>
        <SearchInput
          placeholder="Search articles…"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
          onFocus={() => searchResults.length && setSearchOpen(true)}
          aria-label="Search articles"
        />
      </div>

      {searchResultsEl}

      <div className={styles.actions}>
        {demoMode ? <span className={styles.badge}>Demo Mode</span> : null}
        <Button variant="primary" size="sm" onClick={onCreateArticle}>
          Create
        </Button>
        <select
          className={styles.select}
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          aria-label="Language"
        >
          {languageOptions}
        </select>

        <div className={styles.userMenu} ref={menuRef}>
          <Button
            variant="ghost"
            icon
            aria-label="User menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className={styles.avatar}>{initials(displayName)}</span>
          </Button>
          {menuOpen ? userMenuItems : null}
        </div>
        <ProToggle />
      </div>
    </header>
  )
}
