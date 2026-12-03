import { describe, expectTypeOf, it } from 'vitest'

import { describeTags, testTags } from './tag-list.js'

describe('tag lists', () => {
  it('keeps the literal tags', () => {
    expectTypeOf(testTags('@sanity', '@light')).toEqualTypeOf<['@sanity', '@light']>()
  })

  it('rejects a run tag on a describe block', () => {
    // @ts-expect-error
    describeTags('@sanity')
  })
})
