import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const storage = new Map<string, string>()

beforeEach(() => {
  vi.resetModules()
  storage.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, value) },
    removeItem: (key: string) => { storage.delete(key) },
    clear: () => { storage.clear() },
    key: (index: number) => [...storage.keys()][index] ?? null,
    get length() { return storage.size }
  })
  vi.stubEnv('VITE_SUPABASE_URL', '')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('local comment mode', () => {
  it('uses a persistent random alias when no name is given', async () => {
    const { addComment, getGuestName, listComments } = await import('./comments')
    const alias = getGuestName()

    expect(alias.split(' ')).toHaveLength(3)
    expect(getGuestName()).toBe(alias)

    const posted = await addComment('video:abc', null, '  Useful band 7 tip  ')
    expect(posted.error).toBeNull()
    expect(posted.data?.author).toBe(alias)

    const listed = await listComments('video:abc')
    expect(listed.error).toBeNull()
    expect(listed.data).toHaveLength(1)
    expect(listed.data[0].body).toBe('Useful band 7 tip')
    expect(listed.data[0].threadId).toBe('video:abc')
  })

  it('keeps an explicit name and isolates comment threads', async () => {
    const { addComment, listComments, shuffleGuestName } = await import('./comments')
    await addComment('video:one', '  Jane Doe  ', 'First')
    await addComment('video:two', null, 'Second')

    const first = await listComments('video:one')
    const second = await listComments('video:two')
    expect(first.data[0].author).toBe('Jane Doe')
    expect(second.data).toHaveLength(1)
    expect(second.data[0].author).not.toBe('Jane Doe')

    const shuffled = shuffleGuestName()
    expect(shuffled.split(' ')).toHaveLength(3)
    expect(shuffled).not.toBe(second.data[0].author)
  })
})
