import type { ReactNode } from 'react'

/** Outline icons for the Pro UI (24px grid, stroke = currentColor). */
function Svg({ size = 18, children }: { size?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

type P = { size?: number }

export const IconMyWork = ({ size }: P) => (
  <Svg size={size}>
    <rect x="3" y="4" width="18" height="13" rx="1.5" />
    <path d="M8 21h8M12 17v4M7 9h6M7 12h4" />
  </Svg>
)
export const IconList = ({ size }: P) => (
  <Svg size={size}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M7 8h10M7 12h10M7 16h10" />
  </Svg>
)
export const IconArticle = ({ size }: P) => (
  <Svg size={size}>
    <path d="M14 3H6a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5V8.5z" />
    <path d="M14 3v5.5h5.5M8 13h8M8 17h8" />
  </Svg>
)
export const IconCaseBase = ({ size }: P) => (
  <Svg size={size}>
    <rect x="3" y="4" width="18" height="16" rx="1.5" />
    <path d="M3 9h18M3 14h18M8 4v16" />
  </Svg>
)
export const IconArticleTypes = ({ size }: P) => (
  <Svg size={size}>
    <rect x="6" y="3" width="14" height="15" rx="1.5" />
    <path d="M4 7v12.5A1.5 1.5 0 0 0 5.5 21H16M10 8h6M10 12h6" />
  </Svg>
)
export const IconShield = ({ size }: P) => (
  <Svg size={size}>
    <path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z" />
    <path d="m8.8 12 2.2 2.2 4.2-4.4" />
  </Svg>
)
export const IconWorkflow = ({ size }: P) => (
  <Svg size={size}>
    <path d="M3 6h11M3 12h7M3 18h11" />
    <circle cx="18" cy="6" r="2" />
    <circle cx="14" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </Svg>
)
export const IconIntelligence = ({ size }: P) => (
  <Svg size={size}>
    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h7A2.5 2.5 0 0 1 16 6.5V8M4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
    <path d="M17 11l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM11 15l.6 1.4L13 17l-1.4.6L11 19l-.6-1.4L9 17l1.4-.6z" />
  </Svg>
)
export const IconTopics = ({ size }: P) => (
  <Svg size={size}>
    <rect x="3" y="9" width="6" height="6" rx="1" />
    <rect x="15" y="3" width="6" height="6" rx="1" />
    <rect x="15" y="15" width="6" height="6" rx="1" />
    <path d="M9 12h3M12 6v12M12 6h3M12 18h3" />
  </Svg>
)
export const IconGlobe = ({ size }: P) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
  </Svg>
)
export const IconThemes = ({ size }: P) => (
  <Svg size={size}>
    <path d="m14.5 4.5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z" />
    <path d="m4 4 6 6M14 14l6 6M4 9.5 9.5 4M14.5 20 20 14.5" />
  </Svg>
)
export const IconOrchestration = ({ size }: P) => (
  <Svg size={size}>
    <ellipse cx="11" cy="5.5" rx="7" ry="2.5" />
    <path d="M4 5.5v6c0 1.4 3.1 2.5 7 2.5M18 5.5V10M4 11.5v6C4 18.9 7.1 20 11 20" />
    <circle cx="18" cy="17" r="3" />
    <path d="M18 15.5V17l1 .8" />
  </Svg>
)
export const IconSearch = ({ size }: P) => (
  <Svg size={size}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </Svg>
)
export const IconBell = ({ size }: P) => (
  <Svg size={size}>
    <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />
  </Svg>
)
export const IconHelp = ({ size }: P) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6v.4M12 17h.01" />
  </Svg>
)
export const IconTranslate = ({ size }: P) => (
  <Svg size={size}>
    <path d="M3 5h9M7.5 3v2M5 5c.6 3 2.6 5.4 5.5 6.5M10 5c-.7 3.3-2.8 6-6 7.5" />
    <path d="m12 21 4-10 4 10M13.4 17.5h5.2" />
  </Svg>
)
export const IconChevronDown = ({ size = 14 }: P) => (
  <Svg size={size}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
)
export const IconChevronRight = ({ size = 14 }: P) => (
  <Svg size={size}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
)
export const IconChevronLeft = ({ size = 14 }: P) => (
  <Svg size={size}>
    <path d="m15 6-6 6 6 6" />
  </Svg>
)
export const IconChevronUp = ({ size = 14 }: P) => (
  <Svg size={size}>
    <path d="m6 15 6-6 6 6" />
  </Svg>
)
export const IconChevronsUp = ({ size = 14 }: P) => (
  <Svg size={size}>
    <path d="m7 11 5-5 5 5M7 18l5-5 5 5" />
  </Svg>
)
export const IconChevronsDown = ({ size = 14 }: P) => (
  <Svg size={size}>
    <path d="m7 6 5 5 5-5M7 13l5 5 5-5" />
  </Svg>
)
export const IconRefresh = ({ size = 15 }: P) => (
  <Svg size={size}>
    <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4" />
  </Svg>
)
export const IconExpand = ({ size = 15 }: P) => (
  <Svg size={size}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </Svg>
)
export const IconCollapse = ({ size = 15 }: P) => (
  <Svg size={size}>
    <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
  </Svg>
)
export const IconPanelRight = ({ size = 15 }: P) => (
  <Svg size={size}>
    <path d="M5 12h11M12 8l4 4-4 4M20 4v16" />
  </Svg>
)
export const IconPanelLeft = ({ size = 15 }: P) => (
  <Svg size={size}>
    <path d="M19 12H8M12 8l-4 4 4 4M4 4v16" />
  </Svg>
)
export const IconKebab = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <circle cx="12" cy="5" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="12" cy="19" r="1.7" />
  </svg>
)
export const IconPlus = ({ size = 16 }: P) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    aria-hidden
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
)
export const IconPaste = ({ size = 16 }: P) => (
  <Svg size={size}>
    <rect x="5" y="4" width="14" height="17" rx="1.5" />
    <path d="M9 4V3h6v1M9 9h6M9 13h6M9 17h4" />
  </Svg>
)
export const IconArrowUp = ({ size = 13 }: P) => (
  <Svg size={size}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Svg>
)
export const IconArrowDown = ({ size = 13 }: P) => (
  <Svg size={size}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Svg>
)
export const IconCheck = ({ size = 15 }: P) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="m4.5 12.5 5 5 10-11" />
  </svg>
)
export const IconPencil = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M4 17.2V20h2.8L17.6 9.2l-2.8-2.8zM20.7 6.1a1 1 0 0 0 0-1.4l-1.4-1.4a1 1 0 0 0-1.4 0l-1.6 1.6 2.8 2.8z" />
  </svg>
)
export const IconLockSolid = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M7 10V7a5 5 0 0 1 10 0v3h1a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 6 10zm2 0h6V7a3 3 0 0 0-6 0z" />
  </svg>
)
/** Workflow / reviewer indicator (person with a gear-ish spark). */
export const IconReviewer = ({ size = 15 }: P) => (
  <Svg size={size}>
    <circle cx="10" cy="7" r="3.2" />
    <path d="M3.5 20c.5-3.6 3.2-6 6.5-6 1.4 0 2.6.4 3.6 1.1M17.5 14.5v2l1.5 1M21.5 17.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0z" />
  </Svg>
)
export const IconUser = ({ size = 15 }: P) => (
  <Svg size={size}>
    <circle cx="12" cy="8" r="3.8" />
    <path d="M4.5 21c.6-4 3.6-6.5 7.5-6.5s6.9 2.5 7.5 6.5" />
  </Svg>
)
export const IconClock = ({ size = 15 }: P) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
)
export const IconSliders = ({ size = 15 }: P) => (
  <Svg size={size}>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Svg>
)
export const IconClose = ({ size = 15 }: P) => (
  <Svg size={size}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
)
export const IconFolder = ({ size = 16 }: P) => (
  <Svg size={size}>
    <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v9.8A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5z" />
  </Svg>
)
/** Expired: clock face with a slash. */
export const IconExpired = ({ size = 15 }: P) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l2.5 1.5M5 5l14 14" />
  </Svg>
)
