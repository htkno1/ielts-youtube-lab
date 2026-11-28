import { useState } from 'react'
import { CalendarDays, Clock3, Eye, Play, ThumbsUp } from 'lucide-react'
import type { Video } from '../types'
import { formatCount, formatDate, formatDuration } from '../lib/format'

interface Props {
  video: Video
  featured?: boolean
}

export function VideoCard({ video, featured = false }: Props) {
  const [thumbnail, setThumbnail] = useState(video.thumbnails.high)

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-panel/80 shadow-card transition duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-accent/10 ${
        featured ? 'lg:flex-row' : ''
      }`}
    >
      <a
        href={`#/video/${video.id}`}
        className={`relative block overflow-hidden bg-black/40 ${featured ? 'lg:w-2/5 lg:shrink-0' : ''}`}
        aria-label={`Watch ${video.title}`}
      >
        <img
          src={thumbnail}
          alt={`Thumbnail for ${video.title}`}
          loading="lazy"
          onError={() => setThumbnail(video.thumbnails.medium)}
          className={`w-full object-cover transition duration-500 group-hover:scale-105 ${featured ? 'h-full min-h-52 lg:min-h-64' : 'aspect-video'}`}
        />
        <span className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" aria-hidden="true" />
        <span className="absolute inset-0 grid place-items-center opacity-90 transition group-hover:opacity-100" aria-hidden="true">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-accent/95 text-ink shadow-lg transition group-hover:scale-110">
            <Play size={20} fill="currentColor" />
          </span>
        </span>
        <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-ink/80 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur">
          {video.category}
        </span>
        <span className="absolute bottom-3 right-3 rounded-md bg-ink/85 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
          {formatDuration(video.durationSeconds)}
        </span>
      </a>

      <div className={`flex flex-1 flex-col gap-3 p-4 ${featured ? 'lg:p-6' : ''}`}>
        <div>
          <a href={`#/video/${video.id}`} className="block">
            <h3
              className={`line-clamp-2 font-semibold leading-snug text-white transition group-hover:text-accent ${featured ? 'text-xl' : 'text-[15px]'}`}
              title={video.title}
            >
              {video.title}
            </h3>
          </a>
          <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent2/25 text-[10px] font-bold text-accent2">
              {video.channel?.name?.charAt(0).toUpperCase() ?? '?'}
            </span>
            <span className="truncate">{video.channel?.name ?? 'Unknown channel'}</span>
          </p>
        </div>

        {featured && video.summary && (
          <p className="line-clamp-3 text-sm leading-relaxed text-slate-300">{video.summary}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/5 pt-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1"><Eye size={13} /> {formatCount(video.viewCount)}</span>
          <span className="inline-flex items-center gap-1"><ThumbsUp size={13} /> {formatCount(video.likeCount)}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays size={13} /> {formatDate(video.publishedAt)}</span>
          <span className="inline-flex items-center gap-1"><Clock3 size={13} /> {formatDuration(video.durationSeconds)}</span>
        </div>
      </div>
    </article>
  )
}
