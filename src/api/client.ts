import type {
  ArticleDetail,
  ArticleStageMoves,
  ArticleWorkflow,
  ArticleSummary,
  ArticleTemplate,
  ArticleType,
  ArticleVersion,
  ArticleVersionDetail,
  ArticleVersionPage,
  ReferencePage,
  ReferenceSection,
  AttachmentRef,
  CreateArticleInput,
  CreateFolderInput,
  DeleteFoldersOptions,
  EditArticleInput,
  EditFolderInput,
  FolderNode,
  MyWorkStageCount,
  QuickAccessList,
  UserProfile,
  ArticleNote,
  CompliancePolicy,
  CustomAttributeDef,
  Portal,
  PortalInput,
  TopicNode,
} from '@/types'
import type { RequestAuth } from './http'
import * as authApi from './auth'
import * as foldersApi from './folders'
import * as articlesApi from './articles'
import * as workspaceApi from './workspace'
import * as authoringApi from './authoring'
import * as portalsApi from './portals'
import * as versionsApi from './versions'
import { withActivity } from '@/store/activityStore'
import { getDemoStore, resetDemoStore } from './demo/demoAdapter'

export type ApiClient = {
  mode: 'live' | 'demo'
  auth: RequestAuth
  getFolderTree: () => Promise<FolderNode[]>
  /** One folder (with `parentId`), used to reveal deep folders in the lazy tree. */
  getFolder: (folderId: string) => Promise<FolderNode>
  /** Load remaining child pages for a folder that still has `hasMoreChildren`. */
  loadMoreFolderChildren: (folder: FolderNode) => Promise<FolderNode>
  createFolder: (input: CreateFolderInput) => Promise<FolderNode>
  editFolder: (input: EditFolderInput) => Promise<FolderNode>
  /** Native multi-id delete (`DELETE /kb/folder/{ids}`). */
  deleteFolders: (ids: string[], options?: DeleteFoldersOptions) => Promise<void>
  moveFolder: (folderId: string, destinationParentId: string) => Promise<void>
  copyFolder: (folderId: string, destinationParentId: string) => Promise<FolderNode | void>
  listArticles: (folderId: string, language?: string) => Promise<ArticleSummary[]>
  getArticle: (id: string, language?: string) => Promise<ArticleDetail>
  /**
   * `languageId` = numeric KB language id when known (user profile);
   * `departmentName` lets the live client look it up otherwise.
   */
  createArticle: (
    input: CreateArticleInput & { languageId?: string; departmentName?: string },
  ) => Promise<ArticleDetail>
  editArticle: (input: EditArticleInput) => Promise<ArticleDetail>
  deleteArticle: (id: string, language?: string) => Promise<void>
  deleteArticles: (ids: string[], language?: string) => Promise<void>
  moveArticle: (id: string, destinationFolderId: string) => Promise<void>
  moveArticles: (ids: string[], destinationFolderId: string) => Promise<void>
  copyArticle: (
    id: string,
    destinationFolderId: string,
    language?: string,
  ) => Promise<ArticleDetail | void>
  copyArticles: (
    ids: string[],
    destinationFolderId: string,
    language?: string,
  ) => Promise<ArticleDetail[]>
  checkout: (
    id: string,
    lastModifiedDate?: string,
    language?: string,
  ) => Promise<ArticleDetail>
  checkin: (
    id: string,
    lastModifiedDate?: string,
    language?: string,
  ) => Promise<ArticleDetail>
  publish: (
    id: string,
    lastModifiedDate?: string,
    language?: string,
  ) => Promise<ArticleDetail>
  listVersions: (id: string, language?: string, page?: number, pageSize?: number) => Promise<ArticleVersionPage>
  getVersion: (id: string, versionId: string, language?: string) => Promise<ArticleVersionDetail>
  /** Make a copy of an older version the latest version (not allowed while someone else holds the lock). */
  revertToVersion: (id: string, version: ArticleVersion, language?: string) => Promise<void>
  deleteVersions: (id: string, versionIds: string[], language?: string) => Promise<void>
  editVersionLabel: (id: string, version: ArticleVersion, label: string, language?: string) => Promise<void>
  cancelScheduledVersion: (id: string, version: ArticleVersion, language?: string) => Promise<void>
  listReferences: (
    section: ReferenceSection,
    articleId: string,
    language?: string,
    page?: number,
    pageSize?: number,
  ) => Promise<ReferencePage>
  /** Workflow with its ordered review stages. */
  getArticleWorkflow: (workflowId: string) => Promise<ArticleWorkflow>
  /** Stages the current user may move this article to (Published included when allowed). */
  getStageMoves: (articleId: string) => Promise<ArticleStageMoves>
  /** Check in and move a checked-out article to another (non-Published) review stage. */
  changeStage: (
    articleId: string,
    reviewStageId: string,
    language?: string,
  ) => Promise<ArticleDetail>
  listArticleTypes: () => Promise<ArticleType[]>
  listArticleTemplates: (articleTypeId: string, language?: string) => Promise<ArticleTemplate[]>
  getArticleTemplate: (templateId: string, language?: string) => Promise<ArticleTemplate>
  listMyWork: (language?: string, reviewStage?: string) => Promise<ArticleSummary[]>
  getMyWorkSummary: (language?: string) => Promise<MyWorkStageCount[]>
  listSuggestionsToReview: (language?: string) => Promise<ArticleSummary[]>
  listQuickAccessLists: (language?: string) => Promise<QuickAccessList[]>
  listQuickAccessArticles: (listId: string, language?: string) => Promise<ArticleSummary[]>
  getAttachments: (id: string, language?: string) => Promise<AttachmentRef[]>
  getNotes: (id: string, language?: string) => Promise<string>
  searchArticles: (query: string, language?: string) => Promise<ArticleSummary[]>
  /** PUT /kb/article/changetype — article must be checked out by the caller. */
  changeArticleType: (id: string, articleTypeName: string, language?: string) => Promise<ArticleDetail>
  listArticleNotes: (id: string, language?: string) => Promise<ArticleNote[]>
  addArticleNote: (id: string, content: string, language?: string) => Promise<void>
  deleteArticleNote: (id: string, noteId: string, language?: string) => Promise<void>
  listRelatedArticles: (id: string, language?: string) => Promise<ArticleSummary[]>
  listArticleTopics: (id: string, language?: string) => Promise<TopicNode[]>
  /** Department root topics, or the children of `parentId`. */
  listTopics: (
    options: { departmentId?: string; parentId?: string },
    language?: string,
  ) => Promise<TopicNode[]>
  listCustomAttributeDefs: () => Promise<CustomAttributeDef[]>
  listCompliancePolicies: (departmentId: string) => Promise<CompliancePolicy[]>
  getArticleCompliancePolicy: (id: string) => Promise<CompliancePolicy | null>
  setArticleCompliancePolicy: (id: string, policyId: string | null, language?: string) => Promise<void>
  uploadAttachment: (id: string, file: File, language?: string) => Promise<void>
  unlinkAttachments: (id: string, attachmentIds: string[], language?: string) => Promise<void>
  listPortals: (departmentId: string) => Promise<Portal[]>
  getPortal: (id: string) => Promise<Portal>
  createPortal: (input: PortalInput) => Promise<Portal>
  editPortal: (input: PortalInput) => Promise<Portal>
  fetchCurrentUser: () => Promise<UserProfile | null>
  logout: () => Promise<void>
}

export function createDemoClient(): ApiClient {
  const store = resetDemoStore()
  const auth: RequestAuth = {
    serverUrl: 'demo://local',
    demoMode: true,
  }

  return withActivity<ApiClient>({
    mode: 'demo',
    auth,
    getFolderTree: async () => store.getFolderTree(),
    getFolder: async (id) => store.getFolder(id),
    loadMoreFolderChildren: async (folder) => ({
      ...folder,
      hasMoreChildren: false,
      childrenNextPage: undefined,
    }),
    createFolder: async (input) => store.createFolder(input),
    editFolder: async (input) => store.editFolder(input),
    deleteFolders: async (ids) => store.deleteFolders(ids),
    moveFolder: async (folderId, dest) => {
      store.moveFolder(folderId, dest)
    },
    copyFolder: async (folderId, dest) => store.copyFolder(folderId, dest),
    listArticles: async (folderId) => store.listArticles(folderId),
    getArticle: async (id) => store.getArticle(id),
    createArticle: async (input) => store.createArticle(input),
    editArticle: async (input) => store.editArticle(input),
    deleteArticle: async (id) => store.deleteArticle(id),
    deleteArticles: async (ids) => {
      for (const id of ids) store.deleteArticle(id)
    },
    moveArticle: async (id, dest) => {
      store.moveArticle(id, dest)
    },
    moveArticles: async (ids, dest) => {
      for (const id of ids) store.moveArticle(id, dest)
    },
    copyArticle: async (id, dest) => store.copyArticle(id, dest),
    copyArticles: async (ids, dest) =>
      ids.map((id) => store.copyArticle(id, dest)),
    checkout: async (id) => store.checkout(id),
    checkin: async (id) => store.checkin(id),
    publish: async (id) => store.publish(id),
    listVersions: async (id, _l, page = 1, pageSize = 25) => store.listVersions(id, page, pageSize),
    getVersion: async (id, versionId) => store.getVersion(id, versionId),
    revertToVersion: async (id, v) => store.revertToVersion(id, v.id),
    deleteVersions: async (id, ids) => store.deleteVersions(id, ids),
    editVersionLabel: async (id, v, label) => store.editVersionLabel(id, v.id, label),
    cancelScheduledVersion: async (id, v) => store.cancelScheduledVersion(id, v.id),
    listReferences: async (section, id, _l, page = 1, pageSize = 25) =>
      store.listReferences(section, id, page, pageSize),
    getArticleWorkflow: async (id) => store.getWorkflow(id),
    getStageMoves: async (id) => store.getStageMoves(id),
    changeStage: async (id, stageId) => store.changeStage(id, stageId),
    listArticleTypes: async () => store.articleTypes,
    listArticleTemplates: async (typeId) => store.listArticleTemplates(typeId),
    getArticleTemplate: async (id) => store.getArticleTemplate(id),
    listMyWork: async (_lang, stage) => store.listMyWork(stage),
    getMyWorkSummary: async () => store.getMyWorkSummary(),
    listSuggestionsToReview: async () => store.listSuggestionsToReview(),
    listQuickAccessLists: async () => store.listQuickAccessLists(),
    listQuickAccessArticles: async (id) => store.listQuickAccessArticles(id),
    getAttachments: async (id) => store.getArticle(id).attachments ?? [],
    getNotes: async (id) => store.getArticle(id).notes ?? '',
    searchArticles: async (query) => store.searchArticles(query),
    changeArticleType: async (id, typeName) => store.changeArticleType(id, typeName),
    listArticleNotes: async (id) => store.listNotes(id),
    addArticleNote: async (id, content) => store.addNote(id, content),
    deleteArticleNote: async (id, noteId) => store.deleteNote(id, noteId),
    listRelatedArticles: async (id) => store.listRelated(id),
    listArticleTopics: async (id) => store.articleTopics(id),
    listTopics: async (options) => store.listTopics(options.parentId),
    listCustomAttributeDefs: async () => store.customAttributeDefs(),
    listCompliancePolicies: async () => store.compliancePolicies(),
    getArticleCompliancePolicy: async (id) => store.articleCompliance(id),
    setArticleCompliancePolicy: async (id, policyId) => store.setCompliance(id, policyId),
    uploadAttachment: async (id, file) => store.addAttachment(id, file),
    unlinkAttachments: async (id, ids) => store.removeAttachments(id, ids),
    listPortals: async () => store.portals.map((p) => ({ ...p, topics: [...p.topics] })),
    getPortal: async (id) => store.getPortal(id),
    createPortal: async (input) => store.createPortal(input),
    editPortal: async (input) => store.editPortal(input),
    fetchCurrentUser: async () => store.user, // demo: already has departmentId
    logout: async () => {
      resetDemoStore()
    },
  })
}

export function createLiveClient(auth: RequestAuth): ApiClient {
  return withActivity<ApiClient>({
    mode: 'live',
    auth,
    getFolderTree: () => foldersApi.getFolderTree(auth),
    getFolder: (folderId) => foldersApi.getFolder(auth, folderId),
    loadMoreFolderChildren: (folder) =>
      foldersApi.loadMoreFolderChildren(auth, folder),
    createFolder: (input) => foldersApi.createFolder(auth, input),
    editFolder: (input) => foldersApi.editFolder(auth, input),
    deleteFolders: (ids, options) => foldersApi.deleteFolders(auth, ids, options),
    moveFolder: async (folderId, dest) => {
      await foldersApi.moveFolder(auth, folderId, dest)
    },
    copyFolder: (folderId, dest) => foldersApi.copyFolder(auth, folderId, dest),
    listArticles: (folderId, language) =>
      articlesApi.listArticlesInFolder(auth, folderId, language),
    getArticle: (id, language) => articlesApi.getArticle(auth, id, language),
    createArticle: (input) => articlesApi.createArticle(auth, input),
    editArticle: (input) => articlesApi.editArticle(auth, input),
    deleteArticle: (id, language) => articlesApi.deleteArticle(auth, id, language),
    deleteArticles: (ids, language) =>
      articlesApi.deleteArticles(auth, ids, language),
    moveArticle: async (id, dest) => {
      await articlesApi.moveArticles(auth, [id], dest)
    },
    moveArticles: (ids, dest) => articlesApi.moveArticles(auth, ids, dest),
    copyArticle: (id, dest, language) =>
      articlesApi.copyArticle(auth, id, dest, language),
    copyArticles: (ids, dest, language) =>
      articlesApi.copyArticles(auth, ids, dest, language),
    checkout: (id, lastModifiedDate, language) =>
      articlesApi.checkoutArticle(auth, id, lastModifiedDate, language),
    checkin: (id, lastModifiedDate, language) =>
      articlesApi.checkinArticle(auth, id, lastModifiedDate, language),
    publish: (id, lastModifiedDate, language) =>
      articlesApi.publishArticle(auth, id, lastModifiedDate, language),
    getArticleWorkflow: (workflowId) => articlesApi.getArticleWorkflow(auth, workflowId),
    getStageMoves: (articleId) => articlesApi.getArticleStageMoves(auth, articleId),
    changeStage: (articleId, stageId, language) =>
      articlesApi.changeArticleStage(auth, articleId, stageId, language),
    listVersions: (id, language, page, pageSize) =>
      versionsApi.listVersions(auth, id, language, page, pageSize),
    getVersion: (id, versionId, language) => versionsApi.getVersion(auth, id, versionId, language),
    revertToVersion: (id, v, language) => versionsApi.revertToVersion(auth, id, v, language),
    deleteVersions: (id, ids, language) => versionsApi.deleteVersions(auth, id, ids, language),
    editVersionLabel: (id, v, label, language) =>
      versionsApi.editVersionLabel(auth, id, v, label, language),
    cancelScheduledVersion: (id, v, language) =>
      versionsApi.cancelScheduledVersion(auth, id, v, language),
    listReferences: (section, id, language, page, pageSize) =>
      versionsApi.listReferences(auth, section, id, language, page, pageSize),
    listArticleTypes: () => articlesApi.listArticleTypes(auth),
    listArticleTemplates: (typeId, language) =>
      articlesApi.listArticleTemplates(auth, typeId, language),
    getArticleTemplate: (id, language) =>
      articlesApi.getArticleTemplate(auth, id, language),
    listMyWork: (language, stage) => workspaceApi.listMyWork(auth, language, stage),
    getMyWorkSummary: (language) => workspaceApi.getMyWorkSummary(auth, language),
    listSuggestionsToReview: (language) =>
      workspaceApi.listSuggestionsToReview(auth, language),
    listQuickAccessLists: (language) => workspaceApi.listQuickAccessLists(auth, language),
    listQuickAccessArticles: (id, language) =>
      workspaceApi.listQuickAccessArticles(auth, id, language),
    getAttachments: (id, language) =>
      articlesApi.getArticleAttachments(auth, id, language),
    getNotes: (id, language) => articlesApi.getArticleNotes(auth, id, language),
    searchArticles: (query, language) =>
      articlesApi.searchArticles(auth, query, language),
    changeArticleType: (id, typeName, language) =>
      articlesApi.changeArticleType(auth, id, typeName, language),
    listArticleNotes: (id, language) => authoringApi.listArticleNotes(auth, id, language),
    addArticleNote: (id, content, language) => authoringApi.addArticleNote(auth, id, content, language),
    deleteArticleNote: (id, noteId, language) =>
      authoringApi.deleteArticleNote(auth, id, noteId, language),
    listRelatedArticles: (id, language) => authoringApi.listRelatedArticles(auth, id, language),
    listArticleTopics: (id, language) => authoringApi.listArticleTopics(auth, id, language),
    listTopics: (options, language) => authoringApi.listTopics(auth, options, language),
    listCustomAttributeDefs: () => authoringApi.listCustomAttributeDefs(auth),
    listCompliancePolicies: (departmentId) => authoringApi.listCompliancePolicies(auth, departmentId),
    getArticleCompliancePolicy: (id) => authoringApi.getArticleCompliancePolicy(auth, id),
    setArticleCompliancePolicy: (id, policyId, language) =>
      authoringApi.setArticleCompliancePolicy(auth, id, policyId, language),
    uploadAttachment: (id, file, language) => authoringApi.uploadAttachment(auth, id, file, language),
    unlinkAttachments: (id, ids, language) => authoringApi.unlinkAttachments(auth, id, ids, language),
    listPortals: (departmentId) => portalsApi.listPortals(auth, departmentId),
    getPortal: (id) => portalsApi.getPortal(auth, id),
    createPortal: (input) => portalsApi.createPortal(auth, input),
    editPortal: (input) => portalsApi.editPortal(auth, input),
    fetchCurrentUser: async () => {
      // Prefer login id from session if caller has one in auth.serverUrl context — not available here.
      // Console uses resolveLoggedInUser at login time; this is a best-effort refresh.
      const result = await authApi.fetchCurrentUser(auth)
      return result.user
    },
    logout: () => authApi.sessionLogout(auth),
  })
}

export function getOrCreateDemoStoreUser() {
  return getDemoStore().user
}
