/**
 * One-click Supabase provisioning for IELTS YouTube Lab comments.
 *
 * Reads SUPABASE_ACCESS_TOKEN (a Supabase personal access token), creates or
 * reuses a free project, applies supabase/migrations/0001_comments.sql, reads
 * the publishable key, then writes VITE_SUPABASE_* Actions variables and
 * triggers a new Pages deployment.
 *
 * SUPABASE_API_URL can be overridden for local testing against a mock server.
 * GITHUB_TOKEN / GITHUB_REPOSITORY are optional (skipped outside Actions).
 */
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const API = (process.env.SUPABASE_API_URL ?? 'https://api.supabase.com').replace(/\/$/, '')
const GH_API = (process.env.GITHUB_API_URL ?? 'https://api.github.com').replace(/\/$/, '')
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN?.trim()
const GH_TOKEN = process.env.GITHUB_TOKEN?.trim()
const REPO = process.env.GITHUB_REPOSITORY
const PROJECT_NAME = process.env.SUPABASE_PROJECT_NAME?.trim() || 'ielts-youtube-lab'
const ORG_SLUG = process.env.SUPABASE_ORG_SLUG?.trim()

if (!TOKEN) {
  console.error('SUPABASE_ACCESS_TOKEN is required. Create one at https://supabase.com/dashboard/account/tokens')
  process.exit(1)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function supabase(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'IELTSYouTubeLab-Setup/1.0'
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const raw = await response.text()
  let payload
  try { payload = raw ? JSON.parse(raw) : null } catch { payload = raw }
  if (!response.ok) {
    const detail = typeof payload === 'string' ? payload : JSON.stringify(payload)
    throw new Error(`${method} ${path} failed (HTTP ${response.status}): ${detail.slice(0, 400)}`)
  }
  return payload
}

async function github(path, body, method = 'POST') {
  const response = await fetch(`${GH_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    body: JSON.stringify(body)
  })
  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`GitHub ${method} ${path} failed (HTTP ${response.status}): ${detail.slice(0, 300)}`)
  }
  const raw = await response.text()
  if (!raw) return null
  try { return JSON.parse(raw) } catch { return raw }
}

async function setVariable(name, value) {
  try {
    await github(`/repos/${REPO}/actions/variables`, { name, value })
    console.log(`  created Actions variable ${name}`)
  } catch (error) {
    if (!/HTTP 422|HTTP 409/i.test(error.message)) throw error
    await github(`/repos/${REPO}/actions/variables/${name}`, { value }, 'PATCH')
    console.log(`  updated Actions variable ${name}`)
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : []
}

async function main() {
  let slug = ORG_SLUG
  if (!slug) {
    const organizations = asArray(await supabase('/v1/organizations'))
    slug = organizations.find((org) => org.slug)?.slug
    if (!slug) throw new Error('No Supabase organization found for this token. Pass SUPABASE_ORG_SLUG explicitly.')
  }
  console.log(`Supabase organization: ${slug}`)

  const projects = asArray(await supabase('/v1/projects'))
  let project = projects.find((item) => item.name === PROJECT_NAME)
  if (project) {
    console.log(`Reusing existing project: ${PROJECT_NAME} (${project.ref})`)
  } else {
    const dbPass = randomBytes(24).toString('base64url')
    project = await supabase('/v1/projects', {
      method: 'POST',
      body: { name: PROJECT_NAME, organization_slug: slug, db_pass: dbPass }
    })
    console.log(`Created project: ${PROJECT_NAME} (${project.ref}; database password generated)`)
  }

  const ref = project.ref
  let status = project.status
  for (let attempt = 0; attempt < 40 && status !== 'ACTIVE_HEALTHY'; attempt++) {
    if (/FAILED|REMOVED|RESTORING|UPGRADING/i.test(status ?? '')) {
      throw new Error(`Supabase project entered unexpected status: ${status}`)
    }
    await sleep(15000)
    status = (await supabase(`/v1/projects/${ref}`)).status
    console.log(`  project status: ${status ?? 'unknown'}`)
  }
  if (status !== 'ACTIVE_HEALTHY') throw new Error(`Project did not become healthy (last status: ${status})`)

  const sql = await readFile(new URL('../supabase/migrations/0001_comments.sql', import.meta.url), 'utf8')
  const statements = sql.split(';').map((part) => part.trim()).filter(Boolean)
  for (const statement of statements) {
    await supabase(`/v1/projects/${ref}/database/query`, { method: 'POST', body: { query: statement } })
  }
  console.log(`Applied ${statements.length} SQL statements (table + RLS policies).`)

  const keysPath = `/v1/projects/${ref}/api-keys?reveal=true`
  let keys = asArray(await supabase(keysPath))
  let key = keys.find((item) => item.type === 'publishable') ?? keys.find((item) => item.type === 'legacy' && item.name === 'anon')
  if (!key?.api_key) {
    await supabase(`/v1/projects/${ref}/api-keys`, { method: 'POST', body: { type: 'publishable', name: 'default' } })
    keys = asArray(await supabase(keysPath))
    key = keys.find((item) => item.type === 'publishable')
  }
  if (!key?.api_key) throw new Error('Could not obtain a publishable Supabase key.')

  const projectUrl = `https://${ref}.supabase.co`
  if (GH_TOKEN && REPO) {
    await setVariable('VITE_SUPABASE_URL', projectUrl)
    await setVariable('VITE_SUPABASE_ANON_KEY', key.api_key)
    await setVariable('SUPABASE_PROJECT_REF', ref)
    await github(`/repos/${REPO}/actions/workflows/deploy.yml/dispatches`, { ref: 'main' })
    console.log('Triggered a new GitHub Pages deployment.')
  } else {
    console.log('GITHUB_REPOSITORY/GITHUB_TOKEN absent — skipping GitHub variable setup (local test mode).')
  }

  console.log(JSON.stringify({
    ok: true,
    projectRef: ref,
    projectUrl,
    keyType: key.type,
    keyPrefix: `${String(key.api_key).slice(0, 8)}…`,
    statementsApplied: statements.length
  }))
}

main().catch((error) => {
  console.error(`Setup failed: ${error.message}`)
  process.exitCode = 1
})
