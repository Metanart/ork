export function buildRecordFromKeys<GKey extends string, GValue>(
  keys: readonly GKey[],
  buildValue: (key: GKey) => GValue
): Readonly<Record<GKey, GValue>> {
  const entries = keys.map((key) => [key, buildValue(key)] as const)

  return Object.fromEntries(entries) as Readonly<Record<GKey, GValue>>
}
