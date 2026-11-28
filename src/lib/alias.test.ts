import { describe, expect, it } from 'vitest'
import {
  makeRandomName, normalizeComment, normalizeName, MAX_COMMENT_LENGTH, MAX_NAME_LENGTH
} from './alias'

describe('comment input normalization', () => {
  it('rejects blank names and keeps a sensible maximum', () => {
    expect(normalizeName('   ')).toBeNull()
    expect(normalizeName(null)).toBeNull()
    expect(normalizeName('  Jane   Doe  ')).toBe('Jane Doe')
    expect(normalizeName('x'.repeat(200))).toHaveLength(MAX_NAME_LENGTH)
  })

  it('rejects blank comments and caps length', () => {
    expect(normalizeComment('\n\t ')).toBeNull()
    expect(normalizeComment('  Useful tip  ')).toBe('Useful tip')
    expect(normalizeComment('x'.repeat(5000))).toHaveLength(MAX_COMMENT_LENGTH)
  })
})

describe('random anonymous names', () => {
  it('creates a three-part friendly alias', () => {
    expect(makeRandomName(() => 0)).toBe('Bright Otter 10')
    expect(makeRandomName(() => 0.999999)).toBe('Cosmic Gecko 99')
  })

  it('produces valid names across many draws', () => {
    for (let index = 0; index < 50; index++) {
      const name = makeRandomName()
      expect(normalizeName(name)).toBe(name)
      expect(name.split(' ')).toHaveLength(3)
    }
  })
})
