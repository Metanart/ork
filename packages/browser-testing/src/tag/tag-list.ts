import type { TDomainTag, TTestRunTag, TTestTypeTag, TTestWeightTag } from './tag.js'

type TDescribeTag = TDomainTag | TTestTypeTag | TTestWeightTag
type TCaseTag = TTestRunTag | TTestTypeTag | TTestWeightTag

function createTagList<GAllowed extends string>() {
  return <const GTags extends GAllowed[]>(...tags: GTags) => tags
}

export const describeTags = createTagList<TDescribeTag>()
export const testTags = createTagList<TCaseTag>()
