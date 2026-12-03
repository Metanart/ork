import { describe, expect, it } from 'vitest'

import { TEST_RUN_TAGS, TEST_WEIGHT_TAGS } from './tag.js'
import { testTags } from './tag-list.js'

describe('testTags', () => {
  it('returns the given tags in order', () => {
    expect(testTags(TEST_RUN_TAGS.SANITY, TEST_WEIGHT_TAGS.LIGHT)).toEqual(['@sanity', '@light'])
  })
})
