import type { Filters, Video } from '../types'
import { durationBucket } from './format'

export const DEFAULT_FILTERS: Filters = {
  query: '',
  category: 'All',
  channel: 'All',
  duration: 'All',
  sort: 'newest'
}

export function searchableText(video: Video): string {
  return [
    video.title,
    video.channel?.name ?? '',
    video.category,
    ...video.subtopics,
    video.summary ?? '',
    video.description ?? '',
    ...video.tags
  ].join(' ').toLowerCase()
}

export function filterAndSortVideos(videos: Video[], filters: Filters): Video[] {
  const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean)
  const result = videos.filter((video) => {
    if (filters.category !== 'All' && video.category !== filters.category) return false
    if (filters.channel !== 'All' && video.channel?.name !== filters.channel) return false
    if (filters.duration !== 'All' && durationBucket(video.durationSeconds) !== filters.duration) return false
    if (terms.length === 0) return true
    const text = searchableText(video)
    return terms.every((term) => text.includes(term))
  })

  return result.sort((a, b) => {
    switch (filters.sort) {
      case 'oldest':
        return String(a.publishedAt ?? '').localeCompare(String(b.publishedAt ?? ''))
      case 'views':
        return (b.viewCount ?? -1) - (a.viewCount ?? -1)
      case 'likes':
        return (b.likeCount ?? -1) - (a.likeCount ?? -1)
      case 'duration':
        return (b.durationSeconds ?? -1) - (a.durationSeconds ?? -1)
      default:
        return String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? ''))
    }
  })
}
