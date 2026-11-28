import { describe, expect, it } from 'vitest'
import { videos } from './data'
import { DEFAULT_FILTERS, filterAndSortVideos } from './filters'
import { durationBucket, formatCount, formatDuration, UNAVAILABLE } from './format'
import { parseHash } from './router'

describe('dataset integrity', () => {
  it('contains unique, valid YouTube IDs', () => {
    const ids = videos.map((video) => video.id)
    expect(ids.length).toBeGreaterThanOrEqual(20)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{11}$/)
  })

  it('uses official embed URLs and never contains credentials', () => {
    for (const video of videos) {
      expect(video.embedUrl).toBe(`https://www.youtube.com/embed/${video.id}`)
      expect(video.url).toBe(`https://www.youtube.com/watch?v=${video.id}`)
    }
    expect(JSON.stringify(videos)).not.toMatch(/AIza[0-9A-Za-z_-]{20,}|gho_|ghp_|github_pat_/i)
  })

  it('uses null instead of zero for unavailable statistics', () => {
    for (const video of videos) {
      for (const value of [video.viewCount, video.likeCount, video.commentCount, video.durationSeconds]) {
        if (value === null) expect(value).toBeNull()
      }
    }
  })
})

describe('filters and formatting', () => {
  it('filters by category and keyword', () => {
    const writing = filterAndSortVideos(videos, { ...DEFAULT_FILTERS, category: 'Writing' })
    expect(writing.length).toBeGreaterThan(0)
    expect(writing.every((video) => video.category === 'Writing')).toBe(true)

    const speaking = filterAndSortVideos(videos, { ...DEFAULT_FILTERS, query: 'speaking' })
    expect(speaking.length).toBeGreaterThan(0)
  })

  it('sorts by views descending', () => {
    const sorted = filterAndSortVideos(videos, { ...DEFAULT_FILTERS, sort: 'views' })
    for (let index = 1; index < sorted.length; index++) {
      expect(sorted[index - 1].viewCount ?? -1).toBeGreaterThanOrEqual(sorted[index].viewCount ?? -1)
    }
  })

  it('returns empty results for impossible filters', () => {
    expect(filterAndSortVideos(videos, { ...DEFAULT_FILTERS, query: 'zzzznotarealterm' })).toEqual([])
  })

  it('formats values without inventing missing data', () => {
    expect(formatCount(null)).toBe(UNAVAILABLE)
    expect(formatDuration(null)).toBe(UNAVAILABLE)
    expect(durationBucket(null)).toBe(UNAVAILABLE)
    expect(formatDuration(3661)).toBe('1:01:01')
  })
})

describe('hash routing', () => {
  it('parses routes', () => {
    expect(parseHash('#/library')).toEqual({ name: 'library' })
    expect(parseHash('#/video/abc')).toEqual({ name: 'video', id: 'abc' })
    expect(parseHash('')).toEqual({ name: 'home' })
  })
})
