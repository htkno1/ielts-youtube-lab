import { makeRandomName, normalizeComment, normalizeName } from './alias'

export interface Comment {
  id: string
  threadId: string
  author: string
  body: string
  createdAt: string
}

export interface CommentResult<T> {
  data: T
  error: string | null
}

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const commentsMode: 'shared' | 'local' = url && anonKey ? 'shared' : 'local'
export const commentsConfigured = commentsMode === 'shared'

const STORAGE_KEY = 'ielts-youtube-lab:comments:v1'
const GUEST_NAME_KEY = 'ielts-youtube-lab:guest-name:v1'

type SupabaseClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        order: (column: string, options: { ascending: boolean }) => Promise<{ data: Array<Record<string, unknown>> | null; error: { message: string } | null }>
      }
    }
    insert: (rows: Array<Record<string, string>>) => {
      select: (columns: string) => Promise<{ data: Array<Record<string, unknown>> | null; error: { message: string } | null }>
    }
  }
}

let clientPromise: Promise<SupabaseClient | null> | null = null

async function getClient(): Promise<SupabaseClient | null> {
  if (!commentsConfigured || !url || !anonKey) return null
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      }) as unknown as SupabaseClient
    ).catch(() => null)
  }
  return clientPromise
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function fromRow(row: Record<string, unknown>): Comment {
  return {
    id: text(row.id),
    threadId: text(row.thread_id),
    author: text(row.author, 'Anonymous'),
    body: text(row.body),
    createdAt: text(row.created_at)
  }
}

function readLocal(): Record<string, Comment[]> {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, Comment[]>
      : {}
  } catch {
    return {}
  }
}

function writeLocal(store: Record<string, Comment[]>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage can be disabled (private mode / quota). The in-memory form still works for this session.
  }
}

export function getGuestName(): string {
  try {
    const stored = normalizeName(localStorage.getItem(GUEST_NAME_KEY))
    if (stored) return stored
    const generated = makeRandomName()
    localStorage.setItem(GUEST_NAME_KEY, generated)
    return generated
  } catch {
    return makeRandomName()
  }
}

export function shuffleGuestName(): string {
  const generated = makeRandomName()
  try {
    localStorage.setItem(GUEST_NAME_KEY, generated)
  } catch {
    // Ignore: a fresh random name is still returned.
  }
  return generated
}

export async function listComments(threadId: string): Promise<CommentResult<Comment[]>> {
  const client = await getClient()
  if (!client) {
    const local = readLocal()[threadId] ?? []
    return { data: [...local].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), error: null }
  }
  try {
    const { data, error } = await client
      .from('comments')
      .select('id, thread_id, author, body, created_at')
      .eq('thread_id', threadId)
      .order('created_at', { ascending: true })
    if (error) return { data: [], error: error.message }
    return { data: (data ?? []).map(fromRow), error: null }
  } catch (error) {
    return { data: [], error: error instanceof Error ? error.message : 'Could not load comments.' }
  }
}

export async function addComment(threadId: string, name: string | null, body: string): Promise<CommentResult<Comment | null>> {
  const cleanBody = normalizeComment(body)
  if (!cleanBody) return { data: null, error: 'Comment cannot be empty.' }
  if (!/^[A-Za-z0-9:_-]{1,120}$/.test(threadId)) return { data: null, error: 'Invalid discussion thread.' }

  const author = normalizeName(name) ?? getGuestName()
  const client = await getClient()
  if (!client) {
    const comment: Comment = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      threadId,
      author,
      body: cleanBody,
      createdAt: new Date().toISOString()
    }
    const store = readLocal()
    store[threadId] = [...(store[threadId] ?? []), comment]
    writeLocal(store)
    return { data: comment, error: null }
  }
  try {
    const { data, error } = await client
      .from('comments')
      .insert([{ thread_id: threadId, author, body: cleanBody }])
      .select('id, thread_id, author, body, created_at')
    if (error) return { data: null, error: error.message }
    const row = data?.[0]
    return { data: row ? fromRow(row) : null, error: null }
  } catch (error) {
    return { data: null, error: error instanceof Error ? error.message : 'Could not post your comment.' }
  }
}
