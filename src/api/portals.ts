/**
 * Portal authoring (v20 only; Portal Manager v4 is read-only).
 * Shapes from digital/config/wsapi/body_validation_rules/v20/portal/
 * create_portal.xml and edit_portal.xml:
 *  - create: department.id, name, defaultKBLanguage.code and at least one
 *    topics.selectedTopics[].id are required.
 *  - edit: id + lastModified.date (must match the server value); everything
 *    else is optional. topics.selectedTopics replaces the topic list.
 * Create/edit return no body (201/204), so the caller re-reads the portal.
 */
import type { Portal, PortalInput } from '@/types'
import { apiRequest, wsPath, type RequestAuth } from './http'
import { mapPortal, unwrapList } from './mappers'

/** GET /kb/portals/department/{departmentId}/ — portals the department owns. */
export async function listPortals(auth: RequestAuth, departmentId: string): Promise<Portal[]> {
  const out: Portal[] = []
  for (let page = 1; page <= 20; page++) {
    const data = await apiRequest(
      auth,
      `${wsPath(`kb/portals/department/${encodeURIComponent(departmentId)}/`)}?$pagesize=75&$pagenum=${page}`,
    )
    const rows = unwrapList(data, ['portal', 'portals']).map(mapPortal)
    out.push(...rows)
    if (rows.length < 75) break
  }
  return out
}

/** GET /kb/portals/{id} — full portal, including selected topics and settings. */
export async function getPortal(auth: RequestAuth, portalId: string): Promise<Portal> {
  const data = await apiRequest(auth, wsPath(`kb/portals/${encodeURIComponent(portalId)}`))
  const list = unwrapList(data, ['portal', 'portals'])
  return mapPortal(list[0] ?? data)
}

function settingsBody(input: PortalInput) {
  const body: Record<string, unknown> = {}
  const security: Record<string, unknown> = {}
  if (input.allowCustomerAccess !== undefined) security.allowCustomerAccess = input.allowCustomerAccess
  if (input.requireCustomerAuthentication !== undefined)
    security.requireCustomerAuthentication = input.requireCustomerAuthentication
  if (Object.keys(security).length) body.securitySettings = security

  const article: Record<string, unknown> = {}
  if (input.sortOrderInTopic) article.sortOrderInTopic = { value: input.sortOrderInTopic }
  const related: Record<string, unknown> = {}
  if (input.showRelatedArticleSection !== undefined)
    related.showRelatedArticleSection = input.showRelatedArticleSection
  if (input.includeArticlesInSameTopic !== undefined)
    related.includeArticlesInSameTopic = input.includeArticlesInSameTopic
  if (Object.keys(related).length) article.relatedArticleSettings = related
  if (Object.keys(article).length) body.articleSettings = article

  const search: Record<string, unknown> = {}
  if (input.enableSpellCheck !== undefined) search.enableSpellCheck = input.enableSpellCheck
  if (input.enableInstantAnswers !== undefined) search.enableInstantAnswers = input.enableInstantAnswers
  if (input.maxSearchResultsSize) search.maxSearchResultsSize = input.maxSearchResultsSize
  if (Object.keys(search).length) body.searchSettings = search

  if (input.topics.length) {
    body.topics = { selectedTopics: input.topics.map((t) => ({ id: t.id })) }
  }
  return body
}

/** POST /kb/portals — then find the new portal by name to return it. */
export async function createPortal(auth: RequestAuth, input: PortalInput): Promise<Portal> {
  if (!input.departmentId) throw new Error('A department is required to create a portal')
  if (!input.topics.length) throw new Error('Pick at least one topic for the portal')
  const body = {
    department: { id: Number(input.departmentId) || input.departmentId },
    name: input.name.trim(),
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    defaultKBLanguage: { code: input.defaultLanguage || 'en-us' },
    ...settingsBody(input),
  }
  await apiRequest(auth, wsPath('kb/portals'), { method: 'POST', body: JSON.stringify(body) })
  const all = await listPortals(auth, input.departmentId)
  const created = all
    .filter((p) => p.name.trim().toLowerCase() === input.name.trim().toLowerCase())
    .sort((a, b) => Number(b.id) - Number(a.id))[0]
  return created ? getPortal(auth, created.id) : { ...input, id: '', topics: input.topics } as Portal
}

/** PUT /kb/portals — needs the current lastModified.date (412 on mismatch). */
export async function editPortal(auth: RequestAuth, input: PortalInput): Promise<Portal> {
  if (!input.id) throw new Error('Portal id is required')
  if (!input.lastModifiedDate) throw new Error('Reload the portal before saving')
  const body = {
    id: Number(input.id) || input.id,
    lastModified: { date: input.lastModifiedDate },
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
    ...(input.defaultLanguage ? { defaultKBLanguage: { code: input.defaultLanguage } } : {}),
    ...settingsBody(input),
  }
  await apiRequest(auth, wsPath('kb/portals'), { method: 'PUT', body: JSON.stringify(body) })
  return getPortal(auth, input.id)
}
