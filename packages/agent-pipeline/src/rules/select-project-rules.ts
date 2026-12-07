import type { TProjectRule } from './project-rule.types.js'

const GLOB_CHARACTER_PATTERN = /[*?[\]{}()!]/

function splitPath(path: string): string[] {
  return path.split('/').filter((segment) => segment !== '' && segment !== '.')
}

function readGlobBase(glob: string): string[] {
  const segments = splitPath(glob)
  const globIndex = segments.findIndex((segment) => GLOB_CHARACTER_PATTERN.test(segment))
  return globIndex === -1 ? segments : segments.slice(0, globIndex)
}

function hasPrefix(segments: readonly string[], prefix: readonly string[]): boolean {
  return prefix.every((segment, index) => segments[index] === segment)
}

function isGlobOverlapping(glob: string, targetPath: string): boolean {
  const globBase = readGlobBase(glob)
  const targetSegments = splitPath(targetPath)
  return hasPrefix(targetSegments, globBase) || hasPrefix(globBase, targetSegments)
}

export function selectProjectRules(
  rules: readonly TProjectRule[],
  targetPaths: readonly string[]
): readonly TProjectRule[] {
  return rules.filter(
    (rule) =>
      rule.paths.length === 0 ||
      rule.paths.some((glob) =>
        targetPaths.some((targetPath) => isGlobOverlapping(glob, targetPath))
      )
  )
}
