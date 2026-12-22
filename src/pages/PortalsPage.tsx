import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import clsx from 'clsx'
import { Header } from '@/components/layout/Header'
import { NewArticleDialog } from '@/components/articles/NewArticleDialog'
import { ProSideNav } from '@/components/pro/ProSideNav'
import { NavList, type NavItem } from '@/components/workspace/NavList'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/common/EmptyState'
import { Switch, TopicPickerModal } from '@/components/properties/PropertySections'
import { useConsoleStore } from '@/store/consoleStore'
import { useSessionStore } from '@/store/sessionStore'
import { useToastStore } from '@/store/toastStore'
import { useUiStore } from '@/store/uiStore'
import { loginRedirectForLocation } from '@/utils/authReturn'
import { decodeIdParam, portalPath } from '@/utils/deepLinks'
import { formatDate } from '@/utils/format'
import type { Portal, PortalInput } from '@/types'
import styles from './PortalsPage.module.css'

const NARROW_MQ = '(max-width: 1100px)'
const NEW_ID = 'new'

function blankPortal(lang: string): PortalInput {
  return {
    name: '',
    description: '',
    defaultLanguage: lang,
    topics: [],
    allowCustomerAccess: true,
    requireCustomerAuthentication: false,
    captchaEnabled: false,
    sortOrderInTopic: 'POPULARITY',
    showRelatedArticleSection: true,
    includeArticlesInSameTopic: false,
    enableSpellCheck: true,
    enableInstantAnswers: false,
    maxSearchResultsSize: 10,
  }
}

function toInput(p: Portal): PortalInput {
  const { isMaster: _m, isDefaultPortalForSolve: _d, customerURL: _c, agentURL: _a, createdDate: _cd, departmentName: _dn, ...rest } = p
  return { ...rest, topics: [...p.topics] }
}

function errorText(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

/** Portals: list of the department's portals, with a create / edit form. */
export function PortalsPage() {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const getClient = useSessionStore((s) => s.getClient)
  const user = useSessionStore((s) => s.user)
  const language = useConsoleStore((s) => s.language)
  const bootWorkspace = useConsoleStore((s) => s.bootWorkspace)
  const proMode = useUiStore((s) => s.proMode)
  const pushToast = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams<{ portalId?: string }>()
  const routeId = decodeIdParam(params.portalId)
  const authed = isAuthenticated()
  const departmentId = user?.departmentId

  const [narrow, setNarrow] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(NARROW_MQ).matches : false,
  )
  const [createArticleOpen, setCreateArticleOpen] = useState(false)
  const [portals, setPortals] = useState<Portal[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [current, setCurrent] = useState<Portal | null>(null)
  const [draft, setDraft] = useState<PortalInput | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pickTopics, setPickTopics] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia(NARROW_MQ)
    const onChange = () => setNarrow(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (authed) void bootWorkspace()
  }, [authed, bootWorkspace])

  const loadPortals = useCallback(async () => {
    if (!departmentId) return
    setLoading(true)
    setLoadError('')
    try {
      const list = await getClient().listPortals(departmentId)
      setPortals([...list].sort((a, b) => a.name.localeCompare(b.name)))
    } catch (err) {
      setLoadError(errorText(err, 'Could not load portals'))
    } finally {
      setLoading(false)
    }
  }, [departmentId, getClient])

  useEffect(() => {
    if (authed) void loadPortals()
  }, [authed, loadPortals])

  // Load the portal named in the URL (or start a blank one for /portals/new).
  useEffect(() => {
    if (!authed) return
    if (!routeId) {
      setCurrent(null)
      setDraft(null)
      return
    }
    if (routeId === NEW_ID) {
      setCurrent(null)
      setDraft(blankPortal(language))
      return
    }
    let cancelled = false
    setDetailLoading(true)
    getClient()
      .getPortal(routeId)
      .then((p) => {
        if (cancelled) return
        setCurrent(p)
        setDraft(toInput(p))
      })
      .catch((err) => {
        if (cancelled) return
        setCurrent(null)
        setDraft(null)
        pushToast({ type: 'error', message: errorText(err, 'Could not load the portal') })
      })
      .finally(() => !cancelled && setDetailLoading(false))
    return () => {
      cancelled = true
    }
  }, [authed, routeId, getClient, language, pushToast])

  const navItems = useMemo<NavItem[]>(
    () =>
      portals.map((p) => ({
        id: p.id,
        label: p.name,
        title: p.description ? `${p.name} — ${p.description}` : p.name,
      })),
    [portals],
  )

  if (!authed) {
    return <Navigate to={loginRedirectForLocation(location.pathname + location.search)} replace />
  }

  const isNew = routeId === NEW_ID
  const set = <K extends keyof PortalInput>(key: K, value: PortalInput[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d))
  const languages = user?.languages?.length
    ? user.languages
    : [{ code: language, label: language }]

  const validation = !draft
    ? 'Nothing to save'
    : !draft.name.trim()
      ? 'Enter a portal name'
      : draft.topics.length === 0
        ? 'Choose at least one topic'
        : ''

  const save = async () => {
    if (!draft || validation || saving) return
    if (!departmentId) {
      pushToast({ type: 'error', message: 'Your user profile has no home department' })
      return
    }
    setSaving(true)
    try {
      const input: PortalInput = { ...draft, name: draft.name.trim(), departmentId }
      if (isNew) {
        const created = await getClient().createPortal(input)
        pushToast({ type: 'success', message: `Portal "${created.name}" created` })
        await loadPortals()
        navigate(portalPath(created.id), { replace: true })
      } else {
        const saved = await getClient().editPortal(input)
        setCurrent(saved)
        setDraft(toInput(saved))
        pushToast({ type: 'success', message: 'Portal saved' })
        void loadPortals()
      }
    } catch (err) {
      pushToast({ type: 'error', message: errorText(err, 'Could not save the portal') })
    } finally {
      setSaving(false)
    }
  }

  const pro = proMode && !narrow
  const nameLocked = Boolean(current?.isMaster || current?.isDefaultPortalForSolve)

  const form = draft ? (
    <div className={styles.form}>
      <div className={styles.formHead}>
        <div>
          <h2 className={styles.formTitle}>{isNew ? 'New portal' : current?.name || 'Portal'}</h2>
          {current ? (
            <p className={styles.meta}>
              ID {current.id}
              {current.lastModifiedDate ? ` · Last modified ${formatDate(current.lastModifiedDate)}` : ''}
              {current.isMaster ? ' · Master portal' : ''}
              {current.isDefaultPortalForSolve ? ' · Default portal' : ''}
            </p>
          ) : null}
        </div>
        <div className={styles.actions}>
          <Button
            variant="ghost"
            size="sm"
            disabled={saving}
            onClick={() => (isNew ? navigate(portalPath()) : current && setDraft(toInput(current)))}
          >
            {isNew ? 'Cancel' : 'Discard'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={Boolean(validation) || saving}
            title={validation || undefined}
            onClick={() => void save()}
          >
            {saving ? 'Saving…' : isNew ? 'Create portal' : 'Save portal'}
          </Button>
        </div>
      </div>

      <section className={styles.card}>
        <h3 className={styles.cardTitle}>General</h3>
        <label className={styles.field}>
          <span>Name *</span>
          <input
            className={styles.input}
            value={draft.name}
            disabled={nameLocked}
            maxLength={255}
            onChange={(e) => set('name', e.target.value)}
          />
          {nameLocked ? <small>Master and default portals can't be renamed.</small> : null}
        </label>
        <label className={styles.field}>
          <span>Description</span>
          <textarea
            className={clsx(styles.input, styles.textarea)}
            value={draft.description ?? ''}
            onChange={(e) => set('description', e.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span>Default language</span>
          <select
            className={styles.input}
            value={draft.defaultLanguage ?? ''}
            onChange={(e) => set('defaultLanguage', e.target.value)}
          >
            {languages.some((l) => l.code === draft.defaultLanguage) || !draft.defaultLanguage ? null : (
              <option value={draft.defaultLanguage}>{draft.defaultLanguage}</option>
            )}
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Topics *</h3>
        <p className={styles.help}>Readers of this portal see the articles in these topics.</p>
        {draft.topics.length ? (
          <div className={styles.chips}>
            {draft.topics.map((t) => (
              <span key={t.id} className={styles.chip}>
                {t.name}
                <button
                  type="button"
                  aria-label={`Remove ${t.name}`}
                  onClick={() => set('topics', draft.topics.filter((x) => x.id !== t.id))}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className={styles.warn}>Choose at least one topic.</p>
        )}
        <div>
          <Button size="sm" variant="ghost" onClick={() => setPickTopics(true)}>
            + Choose topics
          </Button>
        </div>
      </section>

      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Access</h3>
        <div className={styles.toggleRow}>
          <span>Allow customer access</span>
          <Switch
            label="Allow customer access"
            checked={Boolean(draft.allowCustomerAccess)}
            onChange={(v) => set('allowCustomerAccess', v)}
          />
        </div>
        <div className={styles.toggleRow}>
          <span>Require customer sign-in</span>
          <Switch
            label="Require customer sign-in"
            checked={Boolean(draft.requireCustomerAuthentication)}
            onChange={(v) => set('requireCustomerAuthentication', v)}
          />
        </div>
        <div className={styles.toggleRow}>
          <span>Show CAPTCHA</span>
          <Switch
            label="Show CAPTCHA"
            checked={Boolean(draft.captchaEnabled)}
            onChange={(v) => set('captchaEnabled', v)}
          />
        </div>
        {current?.customerURL ? (
          <p className={styles.help}>
            Customer URL:{' '}
            <a href={current.customerURL} target="_blank" rel="noreferrer">
              {current.customerURL}
            </a>
          </p>
        ) : null}
      </section>

      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Articles and search</h3>
        <label className={styles.field}>
          <span>Sort articles in a topic by</span>
          <select
            className={styles.input}
            value={draft.sortOrderInTopic ?? 'POPULARITY'}
            onChange={(e) => set('sortOrderInTopic', e.target.value as PortalInput['sortOrderInTopic'])}
          >
            <option value="POPULARITY">Popularity</option>
            <option value="ALPHABETICALLY">Name (A–Z)</option>
          </select>
        </label>
        <div className={styles.toggleRow}>
          <span>Show related articles</span>
          <Switch
            label="Show related articles"
            checked={Boolean(draft.showRelatedArticleSection)}
            onChange={(v) => set('showRelatedArticleSection', v)}
          />
        </div>
        <div className={styles.toggleRow}>
          <span>Include articles from the same topic as related</span>
          <Switch
            label="Include articles from the same topic as related"
            checked={Boolean(draft.includeArticlesInSameTopic)}
            onChange={(v) => set('includeArticlesInSameTopic', v)}
          />
        </div>
        <div className={styles.toggleRow}>
          <span>Spell check searches</span>
          <Switch
            label="Spell check searches"
            checked={Boolean(draft.enableSpellCheck)}
            onChange={(v) => set('enableSpellCheck', v)}
          />
        </div>
        <div className={styles.toggleRow}>
          <span>Instant answers</span>
          <Switch
            label="Instant answers"
            checked={Boolean(draft.enableInstantAnswers)}
            onChange={(v) => set('enableInstantAnswers', v)}
          />
        </div>
        <label className={styles.field}>
          <span>Maximum search results</span>
          <input
            className={clsx(styles.input, styles.narrowInput)}
            type="number"
            min={1}
            max={100}
            value={draft.maxSearchResultsSize ?? ''}
            onChange={(e) =>
              set('maxSearchResultsSize', e.target.value ? Number(e.target.value) : undefined)
            }
          />
        </label>
      </section>

      <TopicPickerModal
        open={pickTopics}
        title="Portal topics"
        initial={draft.topics}
        onClose={() => setPickTopics(false)}
        onDone={(topics) => set('topics', topics)}
      />
    </div>
  ) : detailLoading ? (
    <div className={styles.loading}>Loading portal…</div>
  ) : (
    <EmptyState
      title="Select a portal"
      body="Choose a portal on the left to edit its settings, or create a new one."
    />
  )

  return (
    <div className={styles.shell}>
      <Header onCreateArticle={() => setCreateArticleOpen(true)} />
      <div className={styles.row}>
        {pro ? <ProSideNav /> : null}
        <div className={clsx(styles.body, pro && styles.proBody)}>
          <div className={styles.listCol}>
            <div className={styles.newRow}>
              <Button variant="primary" size="sm" onClick={() => navigate(portalPath(NEW_ID))}>
                + New portal
              </Button>
            </div>
            <NavList
              title="Portals"
              items={navItems}
              activeId={routeId && routeId !== NEW_ID ? routeId : null}
              onSelect={(id) => navigate(portalPath(id))}
              loading={loading}
              onRefresh={() => void loadPortals()}
              emptyText={loadError || 'No portals in your department yet.'}
            />
          </div>
          <main className={`${styles.main} app-scroll`}>{form}</main>
        </div>
      </div>
      <NewArticleDialog open={createArticleOpen} onClose={() => setCreateArticleOpen(false)} />
    </div>
  )
}
