export type Category =
  | 'Writing'
  | 'Reading'
  | 'Listening'
  | 'Speaking'
  | 'Practice Tests'
  | 'Study Strategy'

export interface Channel {
  name: string
  id: string | null
}

export interface Thumbnails {
  default: string
  medium: string
  high: string
  maxres: string
}

export interface Video {
  id: string
  title: string
  description: string | null
  summary: string | null
  summarySource: string | null
  channel: Channel
  thumbnails: Thumbnails
  publishedAt: string | null
  durationSeconds: number | null
  viewCount: number | null
  likeCount: number | null
  commentCount: number | null
  category: Category
  subtopics: string[]
  youtubeCategory: string | null
  tags: string[]
  language: string | null
  url: string
  embedUrl: string
  embeddable: boolean
  playabilityStatus: string
  metadataSource: string
  retrievedAt: string
}

export interface Source {
  name: string
  url: string
  note: string
}

export interface Dataset {
  lastUpdated: string
  topic: string
  description: string
  collectionMethod: string
  apiKeyUsed: boolean
  sources: Source[]
  videos: Video[]
}

export type Route =
  | { name: 'home' }
  | { name: 'library' }
  | { name: 'about' }
  | { name: 'video'; id: string }

export interface Filters {
  query: string
  category: string
  channel: string
  duration: string
  sort: string
}
