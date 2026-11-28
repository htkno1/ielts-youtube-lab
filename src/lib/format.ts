export const UNAVAILABLE = 'Unavailable'

export function formatCount(value: number | null | undefined): string {
  if (value == null) return UNAVAILABLE
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return UNAVAILABLE
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function durationBucket(seconds: number | null | undefined): string {
  if (seconds == null) return UNAVAILABLE
  if (seconds < 600) return 'Under 10 min'
  if (seconds < 1800) return '10–30 min'
  if (seconds < 3600) return '30–60 min'
  return '60+ min'
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return UNAVAILABLE
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return UNAVAILABLE
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date)
}

export function formatUpdated(iso: string | null | undefined): string {
  if (!iso) return UNAVAILABLE
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return UNAVAILABLE
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC'
  }).format(date) + ' UTC'
}
