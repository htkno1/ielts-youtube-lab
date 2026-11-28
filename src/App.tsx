import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  BookOpen, CalendarClock, Compass, ExternalLink, Filter, Layers3, PlayCircle,
  RotateCcw, Search, Sparkles, Video as VideoIcon, X
} from 'lucide-react'
import type { Category, Filters, Route, Video } from './types'
import { CATEGORY_ACCENTS, CATEGORY_DESCRIPTIONS, categories, channels, data, videos } from './lib/data'
import { DEFAULT_FILTERS, filterAndSortVideos } from './lib/filters'
import { formatDate, formatUpdated } from './lib/format'
import { parseHash } from './lib/router'
import { VideoCard } from './components/VideoCard'
import Comments from './components/Comments'

const VideoDetail = lazy(() => import('./components/VideoDetail'))

const DURATION_OPTIONS = ['Under 10 min', '10–30 min', '30–60 min', '60+ min']
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'views', label: 'Most viewed' },
  { value: 'likes', label: 'Most liked' },
  { value: 'duration', label: 'Longest first' }
]

function navigate(hash: string) {
  if (window.location.hash === hash) return
  window.location.hash = hash
}

function HomeView({ onSearch, onCategory }: { onSearch: (query: string) => void; onCategory: (category: string) => void }) {
  const [search, setSearch] = useState('')
  const featured = useMemo(() => [...videos].sort((a, b) => (b.viewCount ?? -1) - (a.viewCount ?? -1)).slice(0, 3), [])
  const latest = useMemo(() => [...videos].sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? ''))).slice(0, 6), [])
  const channelCount = useMemo(() => new Set(videos.map((video) => video.channel?.id).filter(Boolean)).size, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    onSearch(search)
  }

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'IELTS YouTube Lab — public IELTS preparation videos',
    numberOfItems: featured.length,
    itemListElement: featured.map((video, index) => ({
      '@type': 'ListItem', position: index + 1, name: video.title, url: video.url
    }))
  }

  return (
    <main>
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent">
              <Sparkles size={14} /> Free · Source-linked · Weekly refresh
            </p>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-6xl">
              IELTS prep, <span className="bg-gradient-to-r from-accent to-accent2 bg-clip-text text-transparent">properly organized.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Explore {videos.length} public IELTS preparation videos from {channelCount} YouTube channels.
              Search by skill, channel or topic — every video links back to its original creator.
            </p>
            <form onSubmit={submit} className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row" role="search">
              <label className="relative flex-1">
                <span className="sr-only">Search videos</span>
                <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Try “Task 2 essay” or “speaking part 2”"
                  className="w-full rounded-xl border border-white/15 bg-white/5 py-3.5 pl-12 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </label>
              <button type="submit" className="rounded-xl bg-accent px-6 py-3.5 text-sm font-bold text-ink transition hover:bg-emerald-300">
                Search
              </button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span><CalendarClock size={13} className="mr-1 inline" /> Updated {formatUpdated(data.lastUpdated)}</span>
              <a href="#/library" className="text-accent hover:underline">Browse full library →</a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Videos', value: videos.length, icon: <PlayCircle size={18} /> },
            { label: 'Channels', value: channelCount, icon: <VideoIcon size={18} /> },
            { label: 'Categories', value: categories.length, icon: <Layers3 size={18} /> },
            { label: 'Skills covered', value: 4, icon: <BookOpen size={18} /> }
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400">{stat.icon}{stat.label}</p>
              <p className="mt-2 text-2xl font-bold text-white">{stat.value}</p>
            </div>
          ))}
        </section>

        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-white">Most watched</h2>
              <p className="mt-1 text-sm text-slate-400">Popular public lessons, ranked by available view counts.</p>
            </div>
            <a href="#/library" className="shrink-0 text-sm text-accent hover:underline">View all</a>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((video) => <VideoCard key={video.id} video={video} featured />)}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-white">Explore by skill</h2>
          <p className="mt-1 text-sm text-slate-400">Categories are inferred from public titles and descriptions.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category: Category) => (
              <button
                key={category}
                type="button"
                onClick={() => onCategory(category)}
                className={`rounded-2xl border border-white/10 bg-gradient-to-br p-5 text-left transition hover:-translate-y-1 hover:border-accent/40 ${CATEGORY_ACCENTS[category] ?? ''}`}
              >
                <span className="text-lg font-semibold">{category}</span>
                <span className="mt-2 block text-xs text-slate-300">{CATEGORY_DESCRIPTIONS[category]}</span>
                <span className="mt-4 inline-block text-xs font-medium text-white">
                  {videos.filter((video) => video.category === category).length} videos →
                </span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-white">Latest discovered</h2>
              <p className="mt-1 text-sm text-slate-400">Newest videos by published date.</p>
            </div>
            <a href="#/library" className="shrink-0 text-sm text-accent hover:underline">View all</a>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((video) => <VideoCard key={video.id} video={video} />)}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-accent/10 to-accent2/10 p-7 sm:p-10">
          <h2 className="text-xl font-semibold text-white">Every fact has a source</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
            Metadata comes from public YouTube watch pages and YouTube's oEmbed endpoint. Summaries are short excerpts of creators' own descriptions — never transcripts, never invented. Missing values are shown as “Unavailable”.
          </p>
          <a href="#/about" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
            Read the methodology <ExternalLink size={14} />
          </a>
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </main>
  )
}

interface LibraryProps {
  filters: Filters
  setFilters: (next: Filters | ((current: Filters) => Filters)) => void
}

function LibraryView({ filters, setFilters }: LibraryProps) {
  const [visible, setVisible] = useState(12)
  const results = useMemo(() => filterAndSortVideos(videos, filters), [filters])
  const shown = results.slice(0, visible)

  useEffect(() => setVisible(12), [filters])

  function update(key: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-7">
        <h1 className="text-3xl font-bold text-white">Video library</h1>
        <p className="mt-2 text-sm text-slate-400">Search and filter all {videos.length} discovered videos.</p>
      </div>

      <section className="rounded-2xl border border-white/10 bg-panel/70 p-4 sm:p-5" aria-label="Filters">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"><Search size={13} /> Search</span>
            <input
              type="search"
              value={filters.query}
              onChange={(event) => update('query', event.target.value)}
              placeholder="Title, channel, keyword…"
              className="w-full rounded-xl border border-white/15 bg-ink/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"><Filter size={13} /> Category</span>
            <select value={filters.category} onChange={(event) => update('category', event.target.value)} className="w-full rounded-xl border border-white/15 bg-ink/60 px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none">
              <option value="All">All categories</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"><VideoIcon size={13} /> Channel</span>
            <select value={filters.channel} onChange={(event) => update('channel', event.target.value)} className="w-full rounded-xl border border-white/15 bg-ink/60 px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none">
              <option value="All">All channels</option>
              {channels.map((channel) => <option key={channel} value={channel}>{channel}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"><CalendarClock size={13} /> Duration</span>
            <select value={filters.duration} onChange={(event) => update('duration', event.target.value)} className="w-full rounded-xl border border-white/15 bg-ink/60 px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none">
              <option value="All">Any duration</option>
              {DURATION_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"><Compass size={13} /> Sort by</span>
            <select value={filters.sort} onChange={(event) => update('sort', event.target.value)} className="w-full rounded-xl border border-white/15 bg-ink/60 px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none">
              {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <div className="flex items-end">
            <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-200 transition hover:border-accent/50 hover:text-accent">
              <RotateCcw size={14} /> Reset filters
            </button>
          </div>
        </div>
      </section>

      <p className="my-6 text-sm text-slate-400" aria-live="polite">
        Showing <span className="font-semibold text-white">{shown.length}</span> of <span className="font-semibold text-white">{results.length}</span> matching videos
      </p>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/20 bg-white/[0.02] px-6 py-16 text-center">
          <Search className="mx-auto mb-4 text-slate-500" size={32} />
          <h2 className="text-lg font-semibold text-white">No videos match those filters</h2>
          <p className="mt-2 text-sm text-slate-400">Try a broader keyword or reset the filters.</p>
          <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className="mt-5 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-ink">Reset filters</button>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((video) => <VideoCard key={video.id} video={video} />)}
          </div>
          {visible < results.length && (
            <div className="mt-8 text-center">
              <button type="button" onClick={() => setVisible((count) => count + 12)} className="rounded-xl border border-accent/40 px-6 py-3 text-sm font-semibold text-accent transition hover:bg-accent/10">
                Load more ({results.length - visible} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </main>
  )
}

function AboutView() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-white">How this site is built</h1>
      <p className="mt-3 text-slate-300">{data.description}</p>

      <div className="mt-8 space-y-5">
        <section className="rounded-2xl border border-white/10 bg-panel/70 p-6">
          <h2 className="text-lg font-semibold text-white">Data provenance</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            <li>Videos are discovered from public web search results and (in scheduled runs) public YouTube channel RSS feeds.</li>
            <li>Titles, channel IDs, dates, durations, view/like counts and public descriptions are read from public watch pages; titles and authors are verified with YouTube's oEmbed endpoint.</li>
            <li>Summaries are excerpts of creators' own public descriptions. Promotional blocks and links are removed. No transcripts are copied.</li>
            <li>Fields that YouTube does not expose publicly are stored as <code className="rounded bg-black/40 px-1.5 py-0.5 text-accent">null</code> and displayed as “Unavailable”.</li>
            <li>Counts are snapshots, not live values. Snapshot time: {formatUpdated(data.lastUpdated)}.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-panel/70 p-6">
          <h2 className="text-lg font-semibold text-white">Sources</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {data.sources.map((source) => (
              <li key={source.name}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline">
                  {source.name} <ExternalLink size={13} />
                </a>
                <p className="mt-0.5 text-xs text-slate-400">{source.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-panel/70 p-6">
          <h2 className="text-lg font-semibold text-white">Automation</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            A weekly GitHub Actions run deduplicates by video ID and refreshes metadata. With a YouTube Data API v3 key in the <code className="rounded bg-black/40 px-1.5 py-0.5 text-accent">YOUTUBE_API_KEY</code> Actions secret, it can also search for new videos. Without a key, it discovers new uploads from the public RSS feeds of the channels listed in <code className="rounded bg-black/40 px-1.5 py-0.5 text-accent">scripts/channels.json</code>. Every candidate is verified before being added.
          </p>
          <p className="mt-3 text-sm text-slate-400">
            Current API key status: <span className="font-semibold text-amber-300">{data.apiKeyUsed ? 'configured' : 'not configured (public sources only)'}</span>
          </p>
        </section>

        <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.05] p-6">
          <h2 className="text-lg font-semibold text-white">Limitations</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            This is an independent study index. It is not affiliated with IELTS, Cambridge, the British Council, IDP or any creator. Video availability and embedding settings are controlled by YouTube and creators; if a video becomes private or restricted, its embed may stop working even though the metadata snapshot remains. Always consult official IELTS sources for exam rules and scoring.
          </p>
        </section>

        <Comments
          threadId="site"
          title="Site feedback"
          intro="Suggest a video, report a broken embed, or just say hello. Name is optional — leave it blank and we'll pick a random one for you."
        />
      </div>
    </main>
  )
}

function DetailSkeleton() {
  return (
    <main className="mx-auto max-w-6xl animate-pulse px-4 py-12 sm:px-6" aria-busy="true" aria-label="Loading video">
      <div className="h-4 w-32 rounded bg-white/10" />
      <div className="mt-6 aspect-video rounded-2xl bg-white/5" />
      <div className="mt-6 h-8 w-2/3 rounded bg-white/10" />
      <div className="mt-4 h-4 w-1/3 rounded bg-white/5" />
      <p className="mt-10 text-sm text-slate-400">Loading video details…</p>
    </main>
  )
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    document.title = route.name === 'video'
      ? `${videos.find((video) => video.id === route.id)?.title ?? 'Video'} — IELTS YouTube Lab`
      : route.name === 'library'
        ? 'Video Library — IELTS YouTube Lab'
        : route.name === 'about'
          ? 'About — IELTS YouTube Lab'
          : 'IELTS YouTube Lab — Free IELTS Preparation Video Library'
  }, [route])

  function searchFromHero(query: string) {
    setFilters((current) => ({ ...current, query }))
    navigate('#/library')
  }

  function openCategory(category: string) {
    setFilters({ ...DEFAULT_FILTERS, category })
    navigate('#/library')
  }

  const navItems = [
    { label: 'Home', hash: '#/', active: route.name === 'home' },
    { label: 'Library', hash: '#/library', active: route.name === 'library' || route.name === 'video' },
    { label: 'About', hash: '#/about', active: route.name === 'about' }
  ]

  let content
  if (route.name === 'video') {
    const video: Video | undefined = videos.find((item) => item.id === route.id)
    if (!video) {
      content = (
        <main className="mx-auto max-w-2xl px-4 py-20 text-center">
          <X className="mx-auto mb-4 text-slate-500" size={32} />
          <h1 className="text-xl font-semibold text-white">Video not found</h1>
          <p className="mt-2 text-sm text-slate-400">This ID is not in the current dataset.</p>
          <a href="#/library" className="mt-5 inline-block text-accent hover:underline">Back to library</a>
        </main>
      )
    } else {
      const related = videos.filter((item) => item.id !== video.id && item.category === video.category).slice(0, 4)
      content = (
        <Suspense fallback={<DetailSkeleton />}>
          <VideoDetail video={video} related={related} />
        </Suspense>
      )
    }
  } else if (route.name === 'library') {
    content = <LibraryView filters={filters} setFilters={setFilters} />
  } else if (route.name === 'about') {
    content = <AboutView />
  } else {
    content = <HomeView onSearch={searchFromHero} onCategory={openCategory} />
  }

  return (
    <div className="app-bg min-h-screen text-slate-200">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a href="#/" className="flex items-center gap-2.5" aria-label="IELTS YouTube Lab home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent2 font-black text-ink">IY</span>
            <span>
              <span className="block text-sm font-bold text-white">IELTS YouTube Lab</span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">Public study index</span>
            </span>
          </a>
          <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.hash}
                aria-current={item.active ? 'page' : undefined}
                className={`rounded-lg px-2.5 py-2 text-xs font-medium transition sm:px-3.5 sm:text-sm ${
                  item.active ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
            <a href="https://github.com/htkno1/ielts-youtube-lab" target="_blank" rel="noopener noreferrer" className="ml-1 hidden rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 transition hover:border-accent/50 hover:text-accent sm:block">
              GitHub ↗
            </a>
          </nav>
        </div>
      </header>
      <div id="main-content">{content}</div>
      <footer className="border-t border-white/10 bg-ink/60 px-4 py-8 text-center text-xs text-slate-500">
        <p>IELTS YouTube Lab · Independent study index · Not affiliated with IELTS or YouTube</p>
        <p className="mt-2">Data snapshot: {formatDate(data.lastUpdated)} · All videos remain the property of their creators</p>
      </footer>
    </div>
  )
}
