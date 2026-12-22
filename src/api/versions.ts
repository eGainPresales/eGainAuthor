/**
 * Article versions and where-used references (v20 /system/ws/v20/kb).
 *
 * Versions (ArticleResource):
 *  - list:     GET  kb/article/{id}/version?$lang&$pagenum&$pagesize&$attribute
 *              → {article:[{versions:{version:[…]}}], paginationInfo}; newest first.
 *  - one:      GET  kb/article/{id}/version/{versionId}?$attribute=all&$lang
 *  - revert:   POST kb/article/{id}/version/{versionId}/rollback?$lang
 *              body {versions:{version:[{lastModified:{date}}]}} (the chosen version's stamp).
 *              Refused when someone else holds the lock, and for the latest version.
 *  - delete:   DELETE kb/article/{id}/version/{ids}?$lang (not the latest, live or working version)
 *  - edit:     PUT  kb/article/version?$lang  body {id, versions:{version:[{id, lastModified, label}]}}
 *  - cancel scheduled publish:
 *              PUT  kb/article/version/cancel/scheduled?$lang  body {id, versions:{version:[{id, lastModified}]}}
 *
 * References (ReferencesResource): GET kb/references/{type}/{usingArticle|usedInArticle}/{articleId}?$lang
 * ($lang is required). 204 = none.
 */
import type {
  ArticleVersionDetail,
  ArticleVersionPage,
  ReferencePage,
  ReferenceSection,
} from '@/types'
import { apiRequest, wsPath, type RequestAuth } from './http'
import { mapReferenceItem, mapVersionList, paginationCount, unwrapList } from './mappers'

function langParam(language?: string): string {
  return `$lang=${encodeURIComponent(language || 'en-us')}`
}

const LIST_ATTRS = 'label,isLive,availabilityDate,expirationDate,articleState,lastModified,created,versionNumber,name'

export async function listVersions(
  auth: RequestAuth,
  articleId: string,
  language = 'en-us',
  page = 1,
  pageSize = 25,
): Promise<ArticleVersionPage> {
  const data = await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/version`)}?${langParam(language)}&$pagenum=${page}&$pagesize=${pageSize}&$attribute=${LIST_ATTRS}`,
  )
  const { versions, total } = mapVersionList(data)
  return {
    versions,
    total: total ?? (page - 1) * pageSize + versions.length,
    page,
    pageSize,
  }
}

export async function getVersion(
  auth: RequestAuth,
  articleId: string,
  versionId: string,
  language = 'en-us',
): Promise<ArticleVersionDetail> {
  const data = await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/version/${encodeURIComponent(versionId)}`)}?$attribute=all&${langParam(language)}`,
  )
  const { versions } = mapVersionList(data)
  if (!versions[0]) throw new Error('Version not found')
  return versions[0]
}

export async function revertToVersion(
  auth: RequestAuth,
  articleId: string,
  version: { id: string; lastModifiedDate?: string },
  language = 'en-us',
): Promise<void> {
  await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/version/${encodeURIComponent(version.id)}/rollback`)}?${langParam(language)}`,
    {
      method: 'POST',
      body: JSON.stringify({
        versions: { version: [{ lastModified: { date: version.lastModifiedDate } }] },
      }),
    },
  )
}

export async function deleteVersions(
  auth: RequestAuth,
  articleId: string,
  versionIds: string[],
  language = 'en-us',
): Promise<void> {
  await apiRequest(
    auth,
    `${wsPath(`kb/article/${encodeURIComponent(articleId)}/version/${versionIds.map(encodeURIComponent).join(',')}`)}?${langParam(language)}`,
    { method: 'DELETE' },
  )
}

export async function editVersionLabel(
  auth: RequestAuth,
  articleId: string,
  version: { id: string; lastModifiedDate?: string },
  label: string,
  language = 'en-us',
): Promise<void> {
  await apiRequest(auth, `${wsPath('kb/article/version')}?${langParam(language)}`, {
    method: 'PUT',
    body: JSON.stringify({
      id: articleId,
      versions: {
        version: [{ id: version.id, lastModified: { date: version.lastModifiedDate }, label }],
      },
    }),
  })
}

export async function cancelScheduledVersion(
  auth: RequestAuth,
  articleId: string,
  version: { id: string; lastModifiedDate?: string },
  language = 'en-us',
): Promise<void> {
  await apiRequest(auth, `${wsPath('kb/article/version/cancel/scheduled')}?${langParam(language)}`, {
    method: 'PUT',
    body: JSON.stringify({
      id: articleId,
      versions: { version: [{ id: version.id, lastModified: { date: version.lastModifiedDate } }] },
    }),
  })
}

type SectionDef = {
  path: string
  wrapper: string[]
  kind: 'article' | 'casebase' | 'bookmark' | 'other'
}

export const REFERENCE_SECTIONS: Record<ReferenceSection, SectionDef> = {
  articles: { path: 'article/usingArticle', wrapper: ['article'], kind: 'article' },
  bookmarks: { path: 'bookmark/usingArticle', wrapper: ['bookmark'], kind: 'bookmark' },
  cases: { path: 'case/usingArticle', wrapper: ['case'], kind: 'casebase' },
  categories: { path: 'category/usingArticle', wrapper: ['category'], kind: 'other' },
  portals: { path: 'portal/usingArticle', wrapper: ['portal'], kind: 'other' },
  questions: { path: 'question/usingArticle', wrapper: ['question'], kind: 'casebase' },
  resolutionCodes: { path: 'resolutioncode/usingArticle', wrapper: ['resolutionCode', 'resolutioncode'], kind: 'other' },
  suggestions: { path: 'suggestion/usingArticle', wrapper: ['article', 'suggestion'], kind: 'article' },
  topics: { path: 'topic/usingArticle', wrapper: ['topic'], kind: 'other' },
  workflows: { path: 'workflow/usingArticle', wrapper: ['workflow'], kind: 'other' },
  usesArticles: { path: 'article/usedInArticle', wrapper: ['article'], kind: 'article' },
}

export async function listReferences(
  auth: RequestAuth,
  section: ReferenceSection,
  articleId: string,
  language = 'en-us',
  page = 1,
  pageSize = 25,
): Promise<ReferencePage> {
  const def = REFERENCE_SECTIONS[section]
  const data = await apiRequest(
    auth,
    `${wsPath(`kb/references/${def.path}/${encodeURIComponent(articleId)}`)}?${langParam(language)}&$pagenum=${page}&$pagesize=${pageSize}`,
  )
  const items = unwrapList(data, def.wrapper).map((r) => mapReferenceItem(r, def.kind))
  return {
    items,
    total: paginationCount(data) ?? (page - 1) * pageSize + items.length,
    page,
    pageSize,
  }
}
