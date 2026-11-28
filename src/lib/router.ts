import type { Route } from '../types'

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0]
  const parts = path.split('/').filter(Boolean)
  if (parts[0] === 'video' && parts[1]) return { name: 'video', id: parts[1] }
  if (parts[0] === 'library') return { name: 'library' }
  if (parts[0] === 'about') return { name: 'about' }
  return { name: 'home' }
}
