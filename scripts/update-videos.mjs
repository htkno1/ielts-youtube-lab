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

async function discoverWithApi() {
  const queries = [
    'IELTS writing task 2 lesson',
    'IELTS listening practice test',
    'IELTS reading strategy',
    'IELTS speaking part 2',
    'IELTS full mock test'
  ]
  const ids = []
  for (const query of queries) {
    try {
      const url = new URL('https://www.googleapis.com/youtube/v3/search')
      url.searchParams.set('part', 'id')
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
      for (const item of body.items ?? []) if (item.id?.videoId) ids.push(item.id.videoId)
    } catch (error) {
      console.warn(`  search failed for "${query}": ${error instanceof Error ? error.message : error}`)
    }
  }
  return ids
}

async function discoverWithRss() {
  let config
  try {
    config = JSON.parse(await readFile(new URL('scripts/channels.json', root), 'utf8'))
  } catch {
    return []
  }
  const ids = []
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
      const matches = [...xml.matchAll(/<yt:videoId>([\w-]+)<\/yt:videoId>/g)]
      ids.push(...matches.slice(0, 8).map((match) => match[1]))
    } catch (error) {
      console.warn(`  RSS failed for ${channel.name}: ${error instanceof Error ? error.message : error}`)
    }
  }
  return ids
}

const discovered = apiKey ? await discoverWithApi() : await discoverWithRss()
const method = apiKey ? 'youtube_data_api_v3_search' : 'public_channel_rss'
const fresh = [...new Set(discovered)].filter((id) => !known.has(id)).slice(0, maxNew)
console.log(`Discovery: ${method}; ${discovered.length} candidates, ${fresh.length} new after deduplication.`)

function titleKey(video) {
  const normalized = video.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  return `${video.channel?.name ?? ''}|${normalized}`
}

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
