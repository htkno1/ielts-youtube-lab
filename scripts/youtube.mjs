/**
 * Public YouTube metadata reader.
 *
 * No API key required: reads the same metadata that is rendered on a public
 * watch page plus YouTube's public oEmbed endpoint. Only public fields are
 * used. Anything that is not published is reported as null (never zero).
 */
import { classify, summarize } from './classify.mjs';

const USER_AGENT = 'Mozilla/5.0 (compatible; IELTSYouTubeLab/1.0; +https://github.com/htkno1/ielts-youtube-lab)';

function pick(html, regex) {
  const match = html.match(regex);
  return match ? match[1] : null;
}

function jsonString(html, key) {
  const match = html.match(new RegExp(`"${key}":"((?:\\\\.|[^"\\\\])*)"`));
  if (!match) return null;
  try {
    return JSON.parse(`"${match[1]}"`);
  } catch {
    return null;
  }
}

export function validVideoId(id) {
  return /^[A-Za-z0-9_-]{11}$/.test(id);
}

export async function fetchVideo(id, { timeoutMs = 25000, allowOembedFallback = false } = {}) {
  if (!validVideoId(id)) throw new Error(`Invalid video id: ${id}`);
  const watchUrl = `https://www.youtube.com/watch?v=${id}&hl=en`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const [watchResponse, oembedResponse] = await Promise.all([
      fetch(watchUrl, { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' }, signal: controller.signal }),
      fetch(oembedUrl, { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal })
    ]);

    const html = await watchResponse.text();
    const status = pick(html, /"playabilityStatus":\{"status":"([^"]+)"/);
    const oembed = oembedResponse.ok ? await oembedResponse.json().catch(() => null) : null;
    const thumb = (name) => `https://i.ytimg.com/vi/${id}/${name}.jpg`;

    // GitHub Actions IPs can receive LOGIN_REQUIRED on watch pages. When allowed,
    // fall back to oEmbed-only verification and leave all other fields null.
    if ((status && status !== 'OK') || !watchResponse.ok) {
      if (!allowOembedFallback || !oembed?.title) {
        throw new Error(`Not publicly playable (${status ?? `HTTP ${watchResponse.status}`})`);
      }
      const { category, subtopics } = classify(oembed.title, '');
      return {
        id,
        title: oembed.title.trim(),
        description: null,
        summary: null,
        summarySource: null,
        channel: { name: (oembed.author_name ?? 'Unknown channel').trim(), id: null },
        thumbnails: { default: thumb('default'), medium: thumb('mqdefault'), high: thumb('hqdefault'), maxres: thumb('maxresdefault') },
        publishedAt: null,
        durationSeconds: null,
        viewCount: null,
        likeCount: null,
        commentCount: null,
        category,
        subtopics,
        youtubeCategory: null,
        tags: [],
        language: null,
        url: `https://www.youtube.com/watch?v=${id}`,
        embedUrl: `https://www.youtube.com/embed/${id}`,
        embeddable: true,
        playabilityStatus: 'UNKNOWN (oEmbed verified)',
        metadataSource: oembedUrl,
        retrievedAt: new Date().toISOString()
      };
    }

    const title = oembed?.title || jsonString(html, 'title') || pick(html, /<meta name="title" content="([^"]+)">/);
    if (!title) throw new Error('Title unavailable');

    const description = jsonString(html, 'shortDescription');
    const { category, subtopics } = classify(title, description ?? '');
    const publishedAt = pick(html, /"uploadDate":"([^"]+)"/);
    const channelId = pick(html, /"channelId":"(UC[\w-]+)"/);
    const channelName = oembed?.author_name || jsonString(html, 'ownerChannelName') || 'Unknown channel';
    const durationSeconds = Number(pick(html, /"lengthSeconds":"(\d+)"/) ?? null) || null;
    const viewCount = Number(pick(html, /"viewCount":"(\d+)"/) ?? null) || null;
    const likeCount = Number(pick(html, /"likeCount":"(\d+)"/) ?? null) || null;
    const commentCount = Number(pick(html, /"commentCount":"(\d+)"/) ?? null) || null;
    const embeddable = /"playableInEmbed":true/.test(html);

    const summary = summarize(description ?? '');

    return {
      id,
      title: title.trim(),
      description: description ? description.slice(0, 900) : null,
      summary,
      summarySource: summary ? "Creator's public YouTube description (excerpt; not a transcript)" : null,
      channel: { name: channelName.trim(), id: channelId },
      thumbnails: { default: thumb('default'), medium: thumb('mqdefault'), high: thumb('hqdefault'), maxres: thumb('maxresdefault') },
      publishedAt,
      durationSeconds,
      viewCount,
      likeCount,
      commentCount,
      category,
      subtopics,
      youtubeCategory: jsonString(html, 'category'),
      tags: (pick(html, /<meta name="keywords" content="([^"]*)">/) ?? '').split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 12),
      language: null,
      url: `https://www.youtube.com/watch?v=${id}`,
      embedUrl: `https://www.youtube.com/embed/${id}`,
      embeddable,
      playabilityStatus: status ?? 'UNKNOWN',
      metadataSource: watchUrl,
      retrievedAt: new Date().toISOString()
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function collectMany(ids, { concurrency = 5, onProgress = () => {}, allowOembedFallback = false } = {}) {
  const results = [];
  const queue = [...new Set(ids.filter(validVideoId))];
  let cursor = 0;

  async function worker() {
    while (cursor < queue.length) {
      const id = queue[cursor++];
      try {
        const video = await fetchVideo(id, { allowOembedFallback });
        results.push({ ok: true, video });
      } catch (error) {
        results.push({ ok: false, id, error: error instanceof Error ? error.message : String(error) });
      }
      onProgress(results.length, queue.length);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));
  return results;
}
