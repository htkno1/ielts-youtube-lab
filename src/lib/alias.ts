const ADJECTIVES = [
  'Bright', 'Curious', 'Calm', 'Clever', 'Brave', 'Gentle', 'Merry', 'Nimble',
  'Patient', 'Quiet', 'Rapid', 'Sunny', 'Wise', 'Zesty', 'Lucky', 'Cosmic'
]

const ANIMALS = [
  'Otter', 'Fox', 'Panda', 'Heron', 'Tiger', 'Koala', 'Falcon', 'Dolphin',
  'Badger', 'Robin', 'Lynx', 'Whale', 'Owl', 'Moose', 'Seal', 'Gecko'
]

export const MAX_NAME_LENGTH = 60
export const MAX_COMMENT_LENGTH = 1000

/** Trim, collapse whitespace and cap length. Returns null when effectively empty. */
export function normalizeName(value: string | null | undefined): string | null {
  const clean = (value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH)
  return clean.length > 0 ? clean : null
}

/** Normalize comment text; empty or whitespace-only input is rejected. */
export function normalizeComment(value: string | null | undefined): string | null {
  const clean = (value ?? '').trim().slice(0, MAX_COMMENT_LENGTH)
  return clean.length > 0 ? clean : null
}

/** A friendly anonymous identity, e.g. "Curious Otter 47". */
export function makeRandomName(random: () => number = Math.random): string {
  const adjective = ADJECTIVES[Math.floor(random() * ADJECTIVES.length)]
  const animal = ANIMALS[Math.floor(random() * ANIMALS.length)]
  const number = 10 + Math.floor(random() * 90)
  return `${adjective} ${animal} ${number}`
}
