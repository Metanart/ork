const EXACT_SIGNIFICANT_DIGIT_COUNT = 15

export function multiplyAndRoundDown(value: number, ratio: number): number {
  const productWithoutRoundingError = Number(
    (value * ratio).toPrecision(EXACT_SIGNIFICANT_DIGIT_COUNT)
  )

  return Math.floor(productWithoutRoundingError)
}
