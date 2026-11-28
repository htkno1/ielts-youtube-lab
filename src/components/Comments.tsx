import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, MessageCircle, RefreshCw, Send } from 'lucide-react'
import { MAX_COMMENT_LENGTH, normalizeComment } from '../lib/alias'
import {
  addComment, commentsConfigured, getGuestName, listComments, shuffleGuestName,
  type Comment
} from '../lib/comments'

interface Props {
  threadId: string
  title?: string
  intro?: string
}

function relativeTime(iso: string): string {
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return ''
  const minutes = Math.floor((Date.now() - time) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(iso))
}

export default function Comments({ threadId, title = 'Comments', intro }: Props) {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [guestName, setGuestName] = useState(getGuestName)
  const [body, setBody] = useState('')
  const [posting, setPosting] = useState(false)
  const [postError, setPostError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    listComments(threadId).then((result) => {
      if (!active) return
      setComments(result.data)
      setLoadError(result.error)
      setLoading(false)
    })
    return () => { active = false }
  }, [threadId])

  function shuffle() {
    const next = shuffleGuestName()
    setGuestName(next)
    setName('')
    setNotice(`Your random name is now ${next}.`)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const clean = normalizeComment(body)
    if (!clean || posting) return

    setPosting(true)
    setPostError(null)
    setNotice(null)
    const result = await addComment(threadId, name, clean)
    setPosting(false)

    if (result.error) {
      setPostError(result.error)
      return
    }
    const posted = result.data
    if (posted) setComments((current) => [...current, posted])
    setBody('')
    setName('')
    setNotice(commentsConfigured ? 'Comment posted for everyone to see.' : 'Comment saved on this device.')
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-panel/70 p-5 sm:p-6" aria-labelledby={`comments-${threadId}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`comments-${threadId}`} className="flex items-center gap-2 text-lg font-semibold text-white">
          <MessageCircle size={19} className="text-accent" /> {title}
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-slate-300">{comments.length}</span>
        </h2>
        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${commentsConfigured
          ? 'border-accent/30 bg-accent/10 text-accent'
          : 'border-amber-400/30 bg-amber-400/10 text-amber-300'}`}
        >
          {commentsConfigured ? 'Shared with everyone' : 'Saved on this device'}
        </span>
      </div>

      {intro && <p className="mt-2 text-sm text-slate-400">{intro}</p>}

      <form onSubmit={submit} className="mt-5 space-y-3" aria-label="Post a comment">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="flex-1">
            <span className="mb-1.5 block text-xs font-medium text-slate-300">Your name <span className="font-normal text-slate-500">(optional)</span></span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
              placeholder={`Leave blank → ${guestName}`}
              className="w-full rounded-xl border border-white/15 bg-ink/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            />
          </label>
          <button
            type="button"
            onClick={shuffle}
            className="self-start rounded-xl border border-white/15 px-3 py-2.5 text-xs text-slate-300 transition hover:border-accent/50 hover:text-accent sm:mt-6"
            title="Generate a different random name"
          >
            <span className="inline-flex items-center gap-1.5"><RefreshCw size={13} /> Shuffle name</span>
          </button>
        </div>
        <p className="text-xs text-slate-500">
          No name? You will appear as <span className="font-medium text-slate-300">{guestName}</span>. Your random name stays the same until you shuffle it.
        </p>
        <label className="block">
          <span className="sr-only">Comment</span>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            rows={3}
            placeholder="Share a tip, ask a question, or leave feedback…"
            className="w-full resize-y rounded-xl border border-white/15 bg-ink/60 px-3.5 py-3 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">{body.length}/{MAX_COMMENT_LENGTH} characters · Be kind and stay on topic.</span>
          <button
            type="submit"
            disabled={!normalizeComment(body) || posting}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {posting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {posting ? 'Posting…' : 'Post comment'}
          </button>
        </div>
      </form>

      <div className="mt-3 min-h-5 text-xs" aria-live="polite">
        {postError && <span className="inline-flex items-center gap-1.5 text-rose-300"><AlertCircle size={13} /> {postError}</span>}
        {notice && !postError && <span className="inline-flex items-center gap-1.5 text-accent"><CheckCircle2 size={13} /> {notice}</span>}
      </div>

      <div className="mt-5 border-t border-white/10 pt-5" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={15} className="animate-spin" /> Loading comments…</p>
        ) : loadError ? (
          <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-sm text-rose-200">
            Could not load comments: {loadError}
          </div>
        ) : comments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-slate-400">
            No comments yet. Be the first to share a thought.
          </p>
        ) : (
          <ol className="space-y-3">
            {comments.map((comment) => (
              <li key={comment.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent2/25 text-xs font-bold text-accent2">
                    {comment.author.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{comment.author}</p>
                    <p className="text-[11px] text-slate-500">{relativeTime(comment.createdAt)}</p>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">{comment.body}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
