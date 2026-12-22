/**
 * Article property APIs beyond the core article CRUD (v20 /system/ws/v20/kb):
 * notes, related articles, topics, custom attribute metadata, compliance
 * policies and attachments. Request shapes follow the v20 bindings
 * (digital/bindings/.../v20/xsd/kb/*.xsd) and ArticleResource / NoteResource /
 * TopicResource / AttachmentResource.
 */
import type {
  ArticleNote,
  ArticleSummary,
  AttachmentRef,
  CompliancePolicy,
  CustomAttributeDef,
  TopicNode,
} from '@/types'
import { ApiError } from '@/types'
import { apiRequest, wsPath, type RequestAuth } from './http'
import {
  mapArticleSummary,
  mapCompliancePolicy,
  mapCustomAttributeDefs,
  mapNote,
  mapTopic,
  unwrapList,
} from './mappers'

function langParam(language?: string): string {
  return `$lang=${encodeURIComponent(language || 'en-us')}`
}

const PAGE = '$pagesize=75'

/** GET /kb/article/{id}/note — newest first. */
export async function listArticleNotes(
  auth: RequestAuth,
  articleId: string,
  language = 'en-us',
): Promise<ArticleNote[]> {
  const data = await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/note`)}?${langParam(language)}&${PAGE}`,
  )
  return unwrapList(data, ['note', 'notes']).map(mapNote).filter((n) => n.content)
}

/** POST /kb/article/{id}/note — body `{"note":[{"content":".."}]}`. */
export async function addArticleNote(
  auth: RequestAuth,
  articleId: string,
  content: string,
  language = 'en-us',
): Promise<void> {
  await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/note`)}?${langParam(language)}`,
    { method: 'POST', body: JSON.stringify({ note: [{ content }] }) },
  )
}

/** DELETE /kb/article/{id}/note/{ids}. */
export async function deleteArticleNote(
  auth: RequestAuth,
  articleId: string,
  noteId: string,
  language = 'en-us',
): Promise<void> {
  await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/note/${encodeURIComponent(noteId)}`)}?${langParam(language)}`,
    { method: 'DELETE' },
  )
}

/** GET /kb/article/{id}/relatedArticles — directly related articles (204 → none). */
export async function listRelatedArticles(
  auth: RequestAuth,
  articleId: string,
  language = 'en-us',
): Promise<ArticleSummary[]> {
  const data = await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/relatedArticles`)}?${langParam(language)}&${PAGE}`,
  )
  return unwrapList(data, ['article', 'articles']).map((a) => mapArticleSummary(a))
}

/** GET /kb/topic?article={id} — topics the article belongs to. */
export async function listArticleTopics(
  auth: RequestAuth,
  articleId: string,
  language = 'en-us',
): Promise<TopicNode[]> {
  const data = await apiRequest(
    auth,
    `${wsPath('kb/topic')}?article=${encodeURIComponent(articleId)}&${langParam(language)}&${PAGE}`,
  )
  return unwrapList(data, ['topic', 'topics']).map(mapTopic)
}

/**
 * Department root topics (`?department=`) or children of a topic (`?parent=`).
 * Lazy: one level at a time, like the folder tree.
 */
export async function listTopics(
  auth: RequestAuth,
  options: { departmentId?: string; parentId?: string },
  language = 'en-us',
): Promise<TopicNode[]> {
  const selector = options.parentId
    ? `parent=${encodeURIComponent(options.parentId)}`
    : `department=${encodeURIComponent(options.departmentId ?? '')}`
  const out: TopicNode[] = []
  for (let page = 1; page <= 20; page++) {
    const data = await apiRequest(
      auth,
      `${wsPath('kb/topic')}?${selector}&${langParam(language)}&${PAGE}&$pagenum=${page}`,
    )
    const rows = unwrapList(data, ['topic', 'topics']).map(mapTopic)
    out.push(...rows)
    if (rows.length < 75) break
  }
  // ?department= may return the whole tree; keep only the requested level.
  if (!options.parentId) {
    const ids = new Set(out.map((t) => t.id))
    return out.filter((t) => !t.parentId || !ids.has(t.parentId) || t.parentId === t.id)
  }
  return out
}

/** GET /kb/article/attributes?$attribute=custom — custom attribute definitions. */
export async function listCustomAttributeDefs(auth: RequestAuth): Promise<CustomAttributeDef[]> {
  try {
    const data = await apiRequest(auth, `${wsPath('kb/article/attributes')}?$attribute=custom`)
    return mapCustomAttributeDefs(data)
  } catch (err) {
    // No custom attributes defined → treat as empty.
    if (err instanceof ApiError && (err.status === 404 || err.status === 204)) return []
    throw err
  }
}

/** GET /kb/compliancepolicy?department={id} (department is required). */
export async function listCompliancePolicies(
  auth: RequestAuth,
  departmentId: string,
): Promise<CompliancePolicy[]> {
  const data = await apiRequest(
    auth,
    `${wsPath('kb/compliancepolicy')}?department=${encodeURIComponent(departmentId)}`,
  )
  return unwrapList(data, ['compliancePolicy', 'compliancepolicy', 'compliancePolicies']).map(
    mapCompliancePolicy,
  )
}

/** GET /kb/article/{id}/compliancepolicy — null when none (204/404). */
export async function getArticleCompliancePolicy(
  auth: RequestAuth,
  articleId: string,
): Promise<CompliancePolicy | null> {
  try {
    const data = await apiRequest(
      auth,
      wsPath(`kb/article/${encodeURIComponent(articleId)}/compliancepolicy`),
    )
    if (!data) return null
    const list = unwrapList(data, ['compliancePolicy', 'compliancepolicy'])
    const policy = mapCompliancePolicy(list[0] ?? data)
    return policy.id ? policy : null
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}

/**
 * PUT /kb/article/{id}/compliancepolicy/{policyId}?$lang= (no body) to attach,
 * DELETE /kb/article/{id}/compliancepolicy?$lang= to remove.
 */
export async function setArticleCompliancePolicy(
  auth: RequestAuth,
  articleId: string,
  policyId: string | null,
  language = 'en-us',
): Promise<void> {
  const base = `kb/article/${encodeURIComponent(articleId)}/compliancepolicy`
  if (policyId) {
    await apiRequest(auth, `${wsPath(`${base}/${encodeURIComponent(policyId)}`)}?${langParam(language)}`, {
      method: 'PUT',
    })
  } else {
    await apiRequest(auth, `${wsPath(base)}?${langParam(language)}`, { method: 'DELETE' })
  }
}

/**
 * POST /kb/attachment/internal?article={id}&$lang= — multipart/mixed with two
 * parts: the Attachment JSON (`{"name","type":"internal"}`) and the file bytes
 * (MultipartRequestHandler). The article must be checked out by the caller.
 */
export async function uploadAttachment(
  auth: RequestAuth,
  articleId: string,
  file: File,
  language = 'en-us',
): Promise<void> {
  const boundary = `egainAuthor${Math.random().toString(16).slice(2)}${Date.now()}`
  const meta = JSON.stringify({ name: file.name, type: 'internal' })
  const head =
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${meta}\r\n` +
    `--${boundary}\r\nContent-Type: ${file.type || 'application/octet-stream'}\r\n` +
    `Content-Disposition: attachment; filename="${file.name.replace(/"/g, '')}"\r\n\r\n`
  const tail = `\r\n--${boundary}--\r\n`
  const body = new Blob([head, file, tail])
  await apiRequest(
    auth,
    `${wsPath('kb/attachment/internal')}?article=${encodeURIComponent(articleId)}&${langParam(language)}`,
    {
      method: 'POST',
      body,
      skipJsonContentType: true,
      headers: { 'Content-Type': `multipart/mixed; boundary=${boundary}` },
    },
  )
}

/** DELETE /kb/article/{id}/~link/kb/attachment/{ids}?$lang= — remove attachments from the article. */
export async function unlinkAttachments(
  auth: RequestAuth,
  articleId: string,
  attachmentIds: string[],
  language = 'en-us',
): Promise<void> {
  if (!attachmentIds.length) return
  await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/~link/kb/attachment/${attachmentIds.map(encodeURIComponent).join(',')}`)}?${langParam(language)}`,
    { method: 'DELETE' },
  )
}

export type { AttachmentRef }
