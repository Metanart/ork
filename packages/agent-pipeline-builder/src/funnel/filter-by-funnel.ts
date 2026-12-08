export function filterByFunnel<GValue>(layers: readonly (readonly GValue[])[]): readonly GValue[] {
  const [firstLayer = [], ...laterLayers] = layers

  return firstLayer.filter((value) => laterLayers.every((layer) => layer.includes(value)))
}
