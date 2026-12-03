import type { TRoute } from '../route/route.js'

export function buildFullUrl(route: TRoute): string {
  const baseUrl = process.env.BASE_URL

  if (!baseUrl) {
    throw new Error('BASE_URL is not set')
  }

  return new URL(route, baseUrl).toString()
}

export function normalizePath(path: string): string {
  return path.replace(/\/+$/, '') || '/'
}
