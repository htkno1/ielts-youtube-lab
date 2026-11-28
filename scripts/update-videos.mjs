/**
 * Weekly dataset refresh.
 *
 * With YOUTUBE_API_KEY: searches YouTube Data API v3 for new videos (quota-aware).
 * Without a key: discovers new uploads from the public RSS feeds of the channels
 * already in the dataset. Every candidate is verified via public watch-page
 * metadata before it is added. The dataset is never silently rewritten.
 *
 * Run: npm run update:videos
 */
import { readFile, writeFile } from 'node:fs/promises'
import { collectMany } from './youtube.mjs'

const root = new URL('../', import.meta.url)
const dataPath = new URL('data/videos.json', root)
const dataset = JSON.parse(await readFile(dataPath, 'utf8'))
const apiKey = process.env.YOUTUBE_API_KEY?.trim() || ''
const maxNew = Math.max(0, Number(process.env.MAX_VIDEOS_PER_RUN ?? 10))
const known = new Set(dataset.videos.map((video) => video.id))

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function normalizeTitle(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

async function discoverWithApi() {
  const queries = [
    'IELTS writing task 2 lesson',
    'IELTS listening practice test',
    'IELTS reading strategy',
    'IELTS speaking part 2',
    'IELTS full mock test'
  ]
  const candidates = []
  for (const query of queries) {
    try {
      const url = new URL('https://www.googleapis.com/youtube/v3/search')
      url.searchParams.set('part', 'id,snippet')
      url.searchParams.set('type', 'video')
      url.searchParams.set('order', 'date')
      url.searchParams.set('maxResults', '10')
      url.searchParams.set('q', query)
      url.searchParams.set('key', apiKey)
      const response = await fetch(url)
      if (!response.ok) {
        console.warn(`  search failed for "${query}": HTTP ${response.status}`)
        continue
      }
      const body = await response.json()
      for (const item of body.items ?? []) {
        if (item.id?.videoId) {
          candidates.push({ id: item.id.videoId, title: item.snippet?.title ?? '', channel: item.snippet?.channelTitle ?? '' })
        }
      }
    } catch (error) {
      console.warn(`  search failed for "${query}": ${error instanceof Error ? error.message : error}`)
    }
  }
  return candidates
}

async function discoverWithRss() {
  let config
  try {
    config = JSON.parse(await readFile(new URL('scripts/channels.json', root), 'utf8'))
  } catch {
    return []
  }
  const candidates = []
  for (const channel of config.channels ?? []) {
    if (!/^UC[\w-]+$/.test(channel.id ?? '')) continue
    try {
      const response = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`, {
        headers: { 'User-Agent': 'IELTSYouTubeLab/1.0' }
      })
      if (!response.ok) {
        console.warn(`  RSS failed for ${channel.name}: HTTP ${response.status}`)
        continue
      }
      const xml = await response.text()
      for (const entry of xml.split(/<entry>/).slice(1, 9)) {
        const id = entry.match(/<yt:videoId>([\w-]+)<\/yt:videoId>/)?.[1]
        const title = decodeEntities(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '')
        if (id) candidates.push({ id, title, channel: channel.name })
      }
    } catch (error) {
      console.warn(`  RSS failed for ${channel.name}: ${error instanceof Error ? error.message : error}`)
    }
  }
  return candidates
}

const discovered = apiKey ? await discoverWithApi() : await discoverWithRss()
const method = apiKey ? 'youtube_data_api_v3_search' : 'public_channel_rss'

function titleKey(video) {
  return `${video.channel?.name ?? video.channel ?? ''}|${normalizeTitle(video.title ?? '')}`
}

// Deduplicate before capping: repeated titles from one channel must not consume
// the whole run budget.
const seenIds = new Set()
const seenTitles = new Set(dataset.videos.map(titleKey))
const fresh = discovered
  .filter((candidate) => {
    if (!candidate.id || seenIds.has(candidate.id) || known.has(candidate.id)) return false
    seenIds.add(candidate.id)
    if (candidate.title) {
      const key = titleKey(candidate)
      if (seenTitles.has(key)) return false
      seenTitles.add(key)
    }
    return true
  })
  .slice(0, maxNew)
  .map((candidate) => candidate.id)

console.log(`Discovery: ${method}; ${discovered.length} candidates, ${fresh.length} new after deduplication.`)


let changed = false
if (fresh.length > 0) {
  const existingTitles = new Set(dataset.videos.map(titleKey))
  const results = await collectMany(fresh, { concurrency: 4, allowOembedFallback: true })
  const accepted = results
    .filter((result) => result.ok)
    .map((result) => result.video)
    // Conservative gate: only IELTS-related uploads, and no repeated titles per channel.
    .filter((video) => /\bielts\b/i.test(video.title))
    .filter((video) => {
      const key = titleKey(video)
      if (existingTitles.has(key)) return false
      existingTitles.add(key)
      return true
    })
  dataset.videos.push(...accepted)
  for (const item of results.filter((result) => !result.ok)) console.warn(`  skipped ${item.id}: ${item.error}`)
  console.log(`Added ${accepted.length} verified IELTS videos.`)
  changed = accepted.length > 0
}

// Refresh a small rotating slice of existing metadata so counts do not go stale forever.
const refresh = [...dataset.videos]
  .sort((a, b) => String(a.retrievedAt ?? '').localeCompare(String(b.retrievedAt ?? '')))
  .slice(0, 5)
  .map((video) => video.id)
const refreshed = await collectMany(refresh, { concurrency: 3 })
for (const result of refreshed) {
  if (!result.ok) {
    console.warn(`  refresh failed for ${result.id}: ${result.error}`)
    continue
  }
  const index = dataset.videos.findIndex((video) => video.id === result.video.id)
  if (index >= 0 && JSON.stringify(dataset.videos[index]) !== JSON.stringify(result.video)) {
    dataset.videos[index] = result.video
    changed = true
  }
}
console.log(`Refreshed ${refreshed.filter((result) => result.ok).length} existing entries.`)

dataset.videos.sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')))
dataset.apiKeyUsed = Boolean(apiKey)
if (changed) {
  dataset.lastUpdated = new Date().toISOString()
  dataset.collectionMethod = `public_watch_page_metadata + youtube_oembed; weekly:${method}`
  await writeFile(dataPath, `${JSON.stringify(dataset, null, 2)}\n`)
  console.log('Dataset updated.')
} else {
  console.log('No dataset changes; file left untouched.')
}

console.log(JSON.stringify({
  method,
  apiKeyUsed: Boolean(apiKey),
  candidates: discovered.length,
  newVideos: fresh.length,
  changed,
  totalVideos: dataset.videos.length
}))
