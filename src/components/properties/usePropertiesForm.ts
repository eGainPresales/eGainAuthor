import { useCallback, useEffect, useMemo, useState } from 'react'
import { isCheckedOutByUser } from '@/api/mappers'
import { useConsoleStore } from '@/store/consoleStore'
import { useSessionStore } from '@/store/sessionStore'
import { useToastStore } from '@/store/toastStore'
import type {
  ArticleNote,
  ArticleSummary,
  AttachmentRef,
  CompliancePolicy,
  CustomAttribute,
  CustomAttributeDef,
  TopicRef,
} from '@/types'

/** ISO → value for <input type="datetime-local"> (local time). */
export function isoToLocalInput(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** <input type="datetime-local"> value → ISO (UTC). */
export function localInputToIso(value: string): string | undefined {
  if (!value) return undefined
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

type Extras = {
  topics: TopicRef[]
  related: ArticleSummary[]
  compliance: CompliancePolicy | null
  notes: ArticleNote[]
  attachments: AttachmentRef[]
}

const EMPTY_EXTRAS: Extras = { topics: [], related: [], compliance: null, notes: [], attachments: [] }

// Definitions change rarely: cache per session.
let defsCache: Promise<CustomAttributeDef[]> | null = null
let policiesCache: { dept: string; p: Promise<CompliancePolicy[]> } | null = null

function sameList(a: string[], b: string[]) {
  return a.length === b.length && a.every((x, i) => x === b[i])
}

/**
 * Every editable article property, shared by the classic and Pro panels.
 * Edits stay in a draft until `save()`; notes and attachments apply at once.
 * All mutations require the article to be checked out by the current user.
 */
export function usePropertiesForm() {
  const { articleDetail, articleTypes, language, applyArticleApiResult, draftTitle } =
    useConsoleStore()
  const getClient = useSessionStore((s) => s.getClient)
  const user = useSessionStore((s) => s.user)
  const pushToast = useToastStore((s) => s.push)

  const [includeGenAI, setIncludeGenAI] = useState(false)
  const [articleType, setArticleType] = useState('General')
  const [description, setDescription] = useState('')
  const [keywords, setKeywords] = useState('')
  const [summary, setSummary] = useState('')
  const [availability, setAvailability] = useState('')
  const [expiration, setExpiration] = useState('')
  const [questions, setQuestions] = useState<string[]>([])
  const [customValues, setCustomValues] = useState<Record<string, string[]>>({})
  const [topicDraft, setTopicDraft] = useState<TopicRef[]>([])
  const [relatedDraft, setRelatedDraft] = useState<ArticleSummary[]>([])
  const [complianceDraft, setComplianceDraft] = useState<string>('')
  const [noteDraft, setNoteDraft] = useState('')

  const [extras, setExtras] = useState<Extras>(EMPTY_EXTRAS)
  const [extrasLoading, setExtrasLoading] = useState(false)
  const [defs, setDefs] = useState<CustomAttributeDef[]>([])
  const [policies, setPolicies] = useState<CompliancePolicy[]>([])
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  const articleId = articleDetail?.id
  const canEdit = Boolean(articleDetail && isCheckedOutByUser(articleDetail, user))
  const departmentId = user?.departmentId

  // Seed the draft from the loaded article.
  useEffect(() => {
    if (!articleDetail) return
    setIncludeGenAI(Boolean(articleDetail.includeInGenAI))
    setArticleType(articleDetail.articleType ?? 'General')
    setDescription(articleDetail.description ?? '')
    setKeywords(articleDetail.keywords ?? '')
    setSummary(articleDetail.summary ?? '')
    setAvailability(isoToLocalInput(articleDetail.availableDate ?? articleDetail.publishDate))
    setExpiration(isoToLocalInput(articleDetail.expiryDate))
    setQuestions(articleDetail.relatedQuestions ?? [])
    setCustomValues(
      Object.fromEntries(
        (articleDetail.customAttributes ?? []).map((c) => [c.name, c.values?.length ? c.values : c.value ? [c.value] : []]),
      ),
    )
  }, [articleDetail])

  // Definitions + policies (once per session / department).
  useEffect(() => {
    const client = getClient()
    defsCache ??= client.listCustomAttributeDefs().catch(() => [])
    void defsCache.then(setDefs)
    if (departmentId) {
      if (!policiesCache || policiesCache.dept !== departmentId) {
        policiesCache = {
          dept: departmentId,
          p: client.listCompliancePolicies(departmentId).catch(() => []),
        }
      }
      void policiesCache.p.then(setPolicies)
    }
  }, [getClient, departmentId])

  // Topics, related articles, compliance, notes, attachments for this article.
  useEffect(() => {
    if (!articleId) {
      setExtras(EMPTY_EXTRAS)
      return
    }
    let cancelled = false
    const client = getClient()
    setExtrasLoading(true)
    const fallbackTopics = useConsoleStore.getState().articleDetail?.topics ?? []
    void Promise.all([
      client.listArticleTopics(articleId, language).catch(() => fallbackTopics),
      client.listRelatedArticles(articleId, language).catch(() => []),
      client.getArticleCompliancePolicy(articleId).catch(() => null),
      client.listArticleNotes(articleId, language).catch(() => []),
      client
        .getAttachments(articleId, language)
        .catch(() => useConsoleStore.getState().articleDetail?.attachments ?? []),
    ]).then(([topics, related, compliance, notes, attachments]) => {
      if (cancelled) return
      const next: Extras = {
        topics: topics.map((t) => ({ id: t.id, name: t.name })),
        related: related ?? [],
        compliance,
        notes,
        attachments,
      }
      setExtras(next)
      setTopicDraft(next.topics)
      setRelatedDraft(next.related)
      setComplianceDraft(compliance?.id ?? '')
      setExtrasLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [articleId, language, getClient, reloadTick])

  const reloadExtras = useCallback(() => setReloadTick((n) => n + 1), [])

  /** Refresh only notes + attachments, keeping unsaved topic/related picks. */
  const reloadImmediate = useCallback(async () => {
    if (!articleId) return
    const client = getClient()
    const [notes, attachments] = await Promise.all([
      client.listArticleNotes(articleId, language).catch(() => null),
      client.getAttachments(articleId, language).catch(() => null),
    ])
    setExtras((prev) => ({
      ...prev,
      notes: notes ?? prev.notes,
      attachments: attachments ?? prev.attachments,
    }))
  }, [articleId, language, getClient])

  const typeOptions = articleTypes.length
    ? articleTypes
    : [
        { id: 'g', name: 'General' },
        { id: 'f', name: 'FAQ' },
      ]

  // ---- Change detection ----------------------------------------------------
  const original = useMemo(() => {
    const a = articleDetail
    return {
      includeGenAI: Boolean(a?.includeInGenAI),
      articleType: a?.articleType ?? 'General',
      description: a?.description ?? '',
      keywords: a?.keywords ?? '',
      summary: a?.summary ?? '',
      availability: isoToLocalInput(a?.availableDate ?? a?.publishDate),
      expiration: isoToLocalInput(a?.expiryDate),
      questions: a?.relatedQuestions ?? [],
      custom: Object.fromEntries(
        (a?.customAttributes ?? []).map((c) => [c.name, c.values?.length ? c.values : c.value ? [c.value] : []]),
      ) as Record<string, string[]>,
    }
  }, [articleDetail])

  const changedCustom: CustomAttribute[] = Object.entries(customValues)
    .filter(([name, vals]) => !sameList(vals, original.custom[name] ?? []))
    .map(([name, vals]) => ({ name, value: vals.join(', '), values: vals }))

  const origTopicIds = extras.topics.map((t) => t.id)
  const draftTopicIds = topicDraft.map((t) => t.id)
  const linkTopicIds = draftTopicIds.filter((id) => !origTopicIds.includes(id))
  const unlinkTopicIds = origTopicIds.filter((id) => !draftTopicIds.includes(id))

  const origRelatedIds = extras.related.map((a) => a.id)
  const draftRelatedIds = relatedDraft.map((a) => a.id)
  const linkArticleIds = draftRelatedIds.filter((id) => !origRelatedIds.includes(id))
  const unlinkArticleIds = origRelatedIds.filter((id) => !draftRelatedIds.includes(id))

  const cleanQuestions = questions.map((q) => q.trim()).filter(Boolean)
  const questionsChanged = !sameList(cleanQuestions, original.questions)
  const typeChanged = articleType !== original.articleType
  const complianceChanged = complianceDraft !== (extras.compliance?.id ?? '')

  const versionChanged =
    includeGenAI !== original.includeGenAI ||
    description !== original.description ||
    keywords !== original.keywords ||
    summary !== original.summary ||
    availability !== original.availability ||
    expiration !== original.expiration

  const dirty =
    versionChanged ||
    typeChanged ||
    complianceChanged ||
    questionsChanged ||
    changedCustom.length > 0 ||
    linkTopicIds.length + unlinkTopicIds.length > 0 ||
    linkArticleIds.length + unlinkArticleIds.length > 0

  const resetDraft = () => {
    const a = articleDetail
    if (!a) return
    setIncludeGenAI(original.includeGenAI)
    setArticleType(original.articleType)
    setDescription(original.description)
    setKeywords(original.keywords)
    setSummary(original.summary)
    setAvailability(original.availability)
    setExpiration(original.expiration)
    setQuestions(original.questions)
    setCustomValues(original.custom)
    setTopicDraft(extras.topics)
    setRelatedDraft(extras.related)
    setComplianceDraft(extras.compliance?.id ?? '')
  }

  const errorText = (err: unknown, fallback: string) =>
    err instanceof Error && err.message ? err.message : fallback

  /** Save every changed property: edit → change type → compliance. */
  const saveMeta = async () => {
    if (!articleDetail || !canEdit || saving) return
    setSaving(true)
    const client = getClient()
    try {
      let latest = articleDetail
      const needsEdit =
        versionChanged ||
        questionsChanged ||
        changedCustom.length > 0 ||
        linkTopicIds.length + unlinkTopicIds.length > 0 ||
        linkArticleIds.length + unlinkArticleIds.length > 0
      if (needsEdit) {
        latest = await client.editArticle({
          id: articleDetail.id,
          language,
          name: draftTitle || articleDetail.name,
          ...(description !== original.description ? { description } : {}),
          ...(keywords !== original.keywords ? { keywords } : {}),
          ...(summary !== original.summary ? { summary } : {}),
          ...(includeGenAI !== original.includeGenAI ? { includeInGenAI: includeGenAI } : {}),
          ...(availability !== original.availability
            ? { availabilityDate: localInputToIso(availability) ?? null }
            : {}),
          ...(expiration !== original.expiration
            ? { expirationDate: localInputToIso(expiration) ?? null }
            : {}),
          ...(questionsChanged ? { relatedQuestions: cleanQuestions } : {}),
          ...(changedCustom.length ? { customAttributes: changedCustom } : {}),
          linkTopicIds,
          unlinkTopicIds,
          linkArticleIds,
          unlinkArticleIds,
        })
        applyArticleApiResult(latest)
      }
      if (typeChanged) {
        latest = await client.changeArticleType(articleDetail.id, articleType, language)
        applyArticleApiResult(latest)
      }
      if (complianceChanged) {
        await client.setArticleCompliancePolicy(articleDetail.id, complianceDraft || null, language)
      }
      pushToast({ type: 'success', message: 'Properties saved' })
      reloadExtras()
    } catch (err) {
      pushToast({ type: 'error', message: errorText(err, 'Could not save properties') })
    } finally {
      setSaving(false)
    }
  }

  const runNow = async (fn: () => Promise<void>, ok: string, fail: string) => {
    if (!articleDetail || !canEdit) return
    setBusy(true)
    try {
      await fn()
      pushToast({ type: 'success', message: ok })
      await reloadImmediate()
    } catch (err) {
      pushToast({ type: 'error', message: errorText(err, fail) })
    } finally {
      setBusy(false)
    }
  }

  const addNote = () => {
    const content = noteDraft.trim()
    if (!content || !articleDetail) return
    void runNow(
      async () => {
        await getClient().addArticleNote(articleDetail.id, content, language)
        setNoteDraft('')
      },
      'Note added',
      'Could not add the note',
    )
  }

  const deleteNote = (noteId: string) => {
    if (!articleDetail) return
    void runNow(
      () => getClient().deleteArticleNote(articleDetail.id, noteId, language),
      'Note deleted',
      'Could not delete the note',
    )
  }

  const uploadFiles = (files: FileList | File[]) => {
    if (!articleDetail) return
    const list = [...files]
    if (!list.length) return
    void runNow(
      async () => {
        for (const f of list) await getClient().uploadAttachment(articleDetail.id, f, language)
      },
      list.length === 1 ? 'Attachment added' : `${list.length} attachments added`,
      'Could not upload the attachment',
    )
  }

  const removeAttachment = (attachmentId: string) => {
    if (!articleDetail) return
    void runNow(
      () => getClient().unlinkAttachments(articleDetail.id, [attachmentId], language),
      'Attachment removed',
      'Could not remove the attachment',
    )
  }

  return {
    articleDetail,
    language,
    canEdit,
    dirty,
    saving,
    busy,
    extrasLoading,
    // Version fields
    includeGenAI,
    setIncludeGenAI,
    articleType,
    setArticleType,
    typeOptions,
    description,
    setDescription,
    keywords,
    setKeywords,
    summary,
    setSummary,
    availability,
    setAvailability,
    expiration,
    setExpiration,
    // Article-level
    questions,
    setQuestions,
    defs,
    customValues,
    setCustomValue: (name: string, values: string[]) =>
      setCustomValues((prev) => ({ ...prev, [name]: values })),
    topics: topicDraft,
    setTopics: setTopicDraft,
    related: relatedDraft,
    setRelated: setRelatedDraft,
    policies,
    compliance: complianceDraft,
    setCompliance: setComplianceDraft,
    currentCompliance: extras.compliance,
    notes: extras.notes,
    noteDraft,
    setNoteDraft,
    addNote,
    deleteNote,
    attachments: extras.attachments,
    uploadFiles,
    removeAttachment,
    saveMeta,
    resetDraft,
  }
}

export type PropertiesForm = ReturnType<typeof usePropertiesForm>
