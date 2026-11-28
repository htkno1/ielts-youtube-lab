# IELTS YouTube Lab

A free, searchable, automatically refreshed knowledge site for **public IELTS preparation videos on YouTube**.

Live site: <https://htkno1.github.io/ielts-youtube-lab/>
Repository: <https://github.com/htkno1/ielts-youtube-lab>

## What it does

- Discovers publicly available IELTS videos and verifies each one against YouTube watch pages and the public oEmbed endpoint.
- Organizes videos into Writing, Reading, Listening, Speaking, Practice Tests and Study Strategy.
- Provides a homepage, filterable library, per-video detail pages with official YouTube embeds, hash-based routing, SEO/Open Graph metadata, sitemap and robots.txt.
- Allows search by title, channel and keyword; filtering by category, channel and duration; sorting by date, views, likes and duration.
- Refreshes metadata weekly with GitHub Actions, deduplicating by video ID and by normalized title within a channel.
- Lets visitors comment on each video and on the site itself. Name is optional: leaving it blank posts under a friendly random alias such as `Curious Otter 47`, which stays stable until the visitor shuffles it.
- Never exposes credentials in frontend code. Missing metadata is stored as `null` and shown as “Unavailable”, never as zero.

## Stack

React 19 · TypeScript · Vite 6 · Tailwind CSS 3 · Lucide icons · Vitest · Supabase (optional) · GitHub Actions · GitHub Pages.

The site is fully static. Hash routing (`#/library`, `#/video/VIDEO_ID`) means no server-side SPA fallback is needed on GitHub Pages, and Vite's relative `base: './'` keeps asset paths valid under a project subdirectory.

## Local development

```bash
npm ci
npm run dev        # http://localhost:5173
npm run lint
npm run typecheck
npm test
npm run build      # output: dist/
npm run preview
```

## Data and scripts

`data/videos.json` is the canonical dataset:

```json
{
  "lastUpdated": "ISO timestamp",
  "topic": "IELTS preparation",
  "description": "…",
  "collectionMethod": "public_watch_page_metadata + youtube_oembed; weekly:<method>",
  "apiKeyUsed": false,
  "sources": [{ "name": "…", "url": "…", "note": "…" }],
  "videos": [
    {
      "id": "YouTube video ID",
      "title": "Public title",
      "summary": "Excerpt from the creator's public description",
      "summarySource": "Creator's public YouTube description (excerpt; not a transcript)",
      "channel": { "name": "…", "id": "UC…" },
      "publishedAt": "ISO timestamp or null",
      "durationSeconds": 1234,
      "viewCount": 12345,
      "likeCount": 678,
      "commentCount": null,
      "category": "Writing",
      "subtopics": ["Task 2"],
      "url": "https://www.youtube.com/watch?v=…",
      "embedUrl": "https://www.youtube.com/embed/…",
      "embeddable": true,
      "metadataSource": "https://www.youtube.com/watch?v=…",
      "retrievedAt": "ISO timestamp"
    }
  ]
}
```

| Command | Purpose |
| --- | --- |
| `npm run collect` | Rebuild the dataset from `scripts/candidates.json` using public watch-page metadata + oEmbed; also writes `scripts/channels.json`. |
| `npm run update:videos` | Weekly refresh: discover new videos, deduplicate, verify, refresh a rotating slice of existing entries. |

### Discovery modes

1. **No API key (current configuration).** `scripts/update-videos.mjs` reads public YouTube RSS feeds for the channel IDs in `scripts/channels.json`, filters to IELTS-related titles, deduplicates, and verifies each candidate before adding it.
2. **With an API key.** Add a repository Actions secret named `YOUTUBE_API_KEY`. The same script then uses YouTube Data API v3 `search.list` with five conservative queries (≈500 quota units per run) and verifies candidates before adding them. `MAX_VIDEOS_PER_RUN` (default `10`) caps additions. The secret is never written to the dataset or frontend bundle.

GitHub Actions IPs can receive `LOGIN_REQUIRED` on YouTube watch pages. In that case, new candidates are still verified with the public oEmbed endpoint and added with unknown statistics set to `null`; existing entries are never overwritten with incomplete metadata. Local collection (`npm run collect`) always uses full watch-page metadata.

## Comments

Comments appear on every video detail page and on the About page. Visitors may type a name or leave the field blank; blank submissions use a generated alias (stored in `localStorage`, with a **Shuffle name** button). Input is trimmed and capped at 60 characters for names and 1000 for comments; React escapes all content.

There are two storage modes:

| Mode | When | Behaviour |
| --- | --- | --- |
| `local` (default) | Supabase variables are absent | Comments are saved in the visitor's browser only. Clearly labelled “Saved on this device”. No account or setup needed. |
| `shared` | Supabase variables are set | Comments are stored in Supabase and visible to everyone. Labelled “Shared with everyone”. |

### Activate shared comments (one-time setup)

1. Create a **free** project at <https://supabase.com> (signing in with GitHub is easiest).
2. Open **SQL Editor** in that project, paste the whole contents of [`supabase/migrations/0001_comments.sql`](supabase/migrations/0001_comments.sql) and click **Run**. This creates the `comments` table, indexes and append-only Row Level Security policies (public can read and insert, nobody can edit or delete via the anon key).
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. In this GitHub repo go to **Settings → Variables and secrets → Variables → Actions** and create:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon public key
5. Re-run the **Deploy to GitHub Pages** workflow (Actions → Deploy to GitHub Pages → Run workflow). The build picks up the variables and the badge on the site changes to “Shared with everyone”.

The anon key is designed to be public in a browser; the RLS policies are what protect the table. No service-role key is used or committed. Because the project must be created on your own Supabase account, this repository cannot create it automatically.

For local testing of `shared` mode, put the same two values in a `.env.local` file (git-ignored).

## Automation

- `.github/workflows/deploy.yml`: on every push to `main`, runs lint, typecheck, tests and build, then uploads the artifact and deploys to GitHub Pages.
- `.github/workflows/update-videos.yml`: every Monday 06:00 UTC (`cron: 0 6 * * 1`) and on manual dispatch, runs the refresh and commits only if the dataset actually changed. That push triggers deployment.
- GitHub Pages source is set to **GitHub Actions**.

## Attribution and limitations

This is an independent study index, not affiliated with IELTS, Cambridge, the British Council, IDP, YouTube or any creator. All videos remain the property of their creators. The site embeds YouTube's official player and links to original videos; it does not host or copy video or transcript content.

Metadata is a snapshot from public pages, not a live feed. Titles, view counts and likes can change; a creator can make a video private or disable embedding at any time. Automated categories and summaries are inferred from public titles/descriptions and may be imperfect — always verify against the linked source and official IELTS materials.

No API key, token or credential is committed to this repository.
