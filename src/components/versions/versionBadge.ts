import type { ArticleVersion } from '@/types'

export type VersionBadge = { text: string; tone: 'live' | 'scheduled' | 'canceled' | 'published' | 'draft' | 'review' | 'expired' | 'working' }

/** Same order as the Knowledge Hub: live, canceled, scheduled, then the article state. */
export function versionBadge(v: ArticleVersion): VersionBadge {
  if (v.isLive) return { text: 'Live', tone: 'live' }
  if (v.publishCanceled) return { text: 'Publish canceled', tone: 'canceled' }
  if (v.state === 'published' && v.availabilityDate && new Date(v.availabilityDate).getTime() > Date.now())
    return { text: 'Scheduled', tone: 'scheduled' }
  switch (v.state) {
    case 'published':
      return { text: 'Published', tone: 'published' }
    case 'in_review':
    case 'pending':
      return { text: 'In review', tone: 'review' }
    case 'expired':
      return { text: 'Expired', tone: 'expired' }
    case 'transient':
      return { text: 'Working copy', tone: 'working' }
    default:
      return { text: 'Draft', tone: 'draft' }
  }
}
