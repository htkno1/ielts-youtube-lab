/**
 * Rebuild data/videos.json from the curated candidate list.
 * Run: npm run collect
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { collectMany } from './youtube.mjs';

const root = new URL('../', import.meta.url);
const candidates = JSON.parse(await readFile(new URL('scripts/candidates.json', root), 'utf8'));

console.log(`Checking ${candidates.ids.length} candidate videos against public YouTube metadata...`);
const results = await collectMany(candidates.ids, {
  concurrency: 6,
  onProgress: (done, total) => process.stdout.write(`\r  verified ${done}/${total}`)
});
process.stdout.write('\n');

const videos = results
  .filter((result) => result.ok)
  .map((result) => result.video)
  .sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')));

const failed = results.filter((result) => !result.ok);
for (const item of failed) console.warn(`  skipped ${item.id}: ${item.error}`);

const channels = [...new Map(videos.filter((v) => v.channel?.id).map((v) => [v.channel.id, { id: v.channel.id, name: v.channel.name }])).values()]
  .sort((a, b) => a.name.localeCompare(b.name));

const dataset = {
  lastUpdated: new Date().toISOString(),
  topic: 'IELTS preparation',
  description: 'Publicly available IELTS preparation videos, organized by skill and study format. Metadata is read from public YouTube watch pages and oEmbed; no transcripts or copyrighted media are copied.',
  collectionMethod: 'public_watch_page_metadata + youtube_oembed',
  apiKeyUsed: false,
  sources: [
    { name: 'YouTube public watch pages', url: 'https://www.youtube.com/', note: 'Titles, dates, view/like counts, duration, channel IDs and public descriptions.' },
    { name: 'YouTube oEmbed endpoint', url: 'https://www.youtube.com/oembed', note: 'Title and author verification without an API key.' },
    { name: 'Web search discovery', url: 'https://www.google.com/search?q=site%3Ayoutube.com+IELTS+preparation', note: 'Initial public video discovery.' }
  ],
  videos
};

await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/videos.json', root), `${JSON.stringify(dataset, null, 2)}\n`);
await writeFile(new URL('scripts/channels.json', root), `${JSON.stringify({ _comment: 'Channels used by the no-key RSS discovery in the weekly workflow.', channels }, null, 2)}\n`);

console.log(`Wrote ${videos.length} videos and ${channels.length} channels. Skipped ${failed.length} candidates.`);
