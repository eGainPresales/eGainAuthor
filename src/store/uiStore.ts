import { create } from 'zustand'
import { loadUiPrefs, saveUiPrefs } from '@/utils/storage'

/** Reflect Pro mode on <html data-ui="pro"> so CSS modules can scope overrides. */
function applyUiAttr(pro: boolean) {
  if (typeof document === 'undefined') return
  if (pro) document.documentElement.dataset.ui = 'pro'
  else delete document.documentElement.dataset.ui
}

type UiState = {
  proMode: boolean
  setProMode: (pro: boolean) => void
  /** Pro: left nav rail shows icons only. */
  navCollapsed: boolean
  setNavCollapsed: (collapsed: boolean) => void
  /** Pro: folder / article columns collapsed to a slim strip (session only). */
  folderCollapsed: boolean
  setFolderCollapsed: (collapsed: boolean) => void
  articlesCollapsed: boolean
  setArticlesCollapsed: (collapsed: boolean) => void
  /** Pro: editor expanded — folder and article columns hidden (session only). */
  editorExpanded: boolean
  setEditorExpanded: (expanded: boolean) => void
}

const initialPrefs = loadUiPrefs()
applyUiAttr(Boolean(initialPrefs.proMode))

export const useUiStore = create<UiState>((set) => ({
  proMode: Boolean(initialPrefs.proMode),
  setProMode: (pro) => {
    applyUiAttr(pro)
    saveUiPrefs({ proMode: pro })
    set({ proMode: pro })
  },
  navCollapsed: Boolean(initialPrefs.proNavCollapsed),
  setNavCollapsed: (collapsed) => {
    saveUiPrefs({ proNavCollapsed: collapsed })
    set({ navCollapsed: collapsed })
  },
  folderCollapsed: false,
  setFolderCollapsed: (collapsed) => set({ folderCollapsed: collapsed }),
  articlesCollapsed: false,
  setArticlesCollapsed: (collapsed) => set({ articlesCollapsed: collapsed }),
  editorExpanded: false,
  setEditorExpanded: (expanded) => set({ editorExpanded: expanded }),
}))
