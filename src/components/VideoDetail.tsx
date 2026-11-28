import { ArrowLeft, CalendarDays, Clock3, ExternalLink, Eye, Info, MessageSquare, ThumbsUp, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Video } from '../types'
import { formatCount, formatDate, formatDuration, formatUpdated, UNAVAILABLE } from '../lib/format'
import { VideoCard } from './VideoCard'
import Comments from './Comments'

interface Props {
  video: Video
  related: Video[]
}

function Field({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-slate-400">
        {icon}{label}
      </dt>
      <dd className="mt-1.5 truncate text-sm font-medium text-white" title={value}>{value}</dd>
    </div>
  )
}

export default function VideoDetail({ video, related }: Props) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <a href="#/library" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-accent">
        <ArrowLeft size={16} /> Back to library
      </a>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
        <div>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-card">
            {video.embeddable ? (
              <iframe
                key={video.id}
                className="aspect-video w-full"
                src={`${video.embedUrl}?rel=0&modestbranding=1`}
                title={`YouTube player: ${video.title}`}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <div className="grid aspect-video place-items-center p-6 text-center">
                <div>
                  <Info className="mx-auto mb-3 text-amber-300" size={30} />
                  <p className="font-semibold text-white">Embedding is not permitted for this video</p>
                  <a href={video.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-accent hover:underline">
                    Watch on YouTube <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            )}
          </div>

          <h1 className="mt-6 text-2xl font-semibold leading-tight text-white sm:text-3xl">{video.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-400">
            <span className="inline-flex items-center gap-1.5"><Users size={15} /> {video.channel?.name ?? 'Unknown channel'}</span>
            <span aria-hidden="true">•</span>
            <span>{video.category}</span>
            {video.subtopics.map((topic) => (
              <span key={topic} className="rounded-full border border-white/10 px-2.5 py-0.5 text-xs">{topic}</span>
            ))}
          </p>

          {video.summary && (
            <section className="mt-7 rounded-2xl border border-accent/20 bg-accent/[0.06] p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">Summary</h2>
              <p className="mt-3 leading-relaxed text-slate-200">{video.summary}</p>
              <p className="mt-3 text-xs text-slate-400">
                Source: {video.summarySource ?? "Creator's public description"}.{' '}
                <a href={video.metadataSource} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  Verify on YouTube <ExternalLink size={12} />
                </a>
              </p>
            </section>
          )}

          {video.description && (
            <details className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <summary className="cursor-pointer text-sm font-semibold text-slate-200">Public description excerpt</summary>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-400">{video.description}</p>
            </details>
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-panel/70 p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-300">Video metadata</h2>
            <dl className="grid grid-cols-2 gap-3">
              <Field icon={<CalendarDays size={12} />} label="Published" value={formatDate(video.publishedAt)} />
              <Field icon={<Clock3 size={12} />} label="Duration" value={formatDuration(video.durationSeconds)} />
              <Field icon={<Eye size={12} />} label="Views" value={formatCount(video.viewCount)} />
              <Field icon={<ThumbsUp size={12} />} label="Likes" value={formatCount(video.likeCount)} />
              <Field icon={<MessageSquare size={12} />} label="Comments" value={formatCount(video.commentCount)} />
              <Field icon={<Info size={12} />} label="Language" value={video.language ?? UNAVAILABLE} />
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              Counts are a snapshot taken from the public watch page at {formatUpdated(video.retrievedAt)}.
              Values marked “{UNAVAILABLE}” were not published and are never replaced with zero.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-panel/70 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Source & attribution</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Creator: <span className="text-slate-200">{video.channel?.name ?? 'Unknown channel'}</span>. This page embeds YouTube's official player and links back to the original video. No video or transcript is hosted here.
            </p>
            <a href={video.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-accent/40 px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent/10">
              Open original on YouTube <ExternalLink size={14} />
            </a>
            {video.channel?.id && (
              <a href={`https://www.youtube.com/channel/${video.channel.id}`} target="_blank" rel="noopener noreferrer" className="mt-3 block text-xs text-slate-400 hover:text-accent">
                Channel ID: {video.channel.id}
              </a>
            )}
          </div>

          {video.tags.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-panel/70 p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">Public tags</h2>
              <div className="flex flex-wrap gap-2">
                {video.tags.map((tag) => <span key={tag} className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-300">{tag}</span>)}
              </div>
            </div>
          )}
        </aside>
      </div>

      <div className="mt-16">
        <Comments
          threadId={`video:${video.id}`}
          title="Discuss this video"
          intro="Leave a question, note or band-score tip. Add a name or leave it blank for a random one."
        />
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-xl font-semibold text-white">Related videos</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => <VideoCard key={item.id} video={item} />)}
          </div>
        </section>
      )}
    </main>
  )
}
