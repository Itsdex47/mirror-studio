import {createImageUrlBuilder} from '@sanity/image-url'
import {dataset, projectId} from './env'

const builder = createImageUrlBuilder({projectId, dataset})

export function urlFor(source: Parameters<typeof builder.image>[0]) {
  return builder.image(source)
}

export function imageUrl(
  source: Parameters<typeof builder.image>[0] | null | undefined,
  width = 1600,
): string {
  if (!source) return ''
  // Prefer already-resolved asset URLs from GROQ projections
  const maybeUrl =
    typeof source === 'object' &&
    source &&
    'asset' in source &&
    source.asset &&
    typeof source.asset === 'object' &&
    'url' in source.asset
      ? (source.asset as {url?: string}).url
      : undefined
  if (maybeUrl) return maybeUrl
  try {
    return urlFor(source).width(width).auto('format').url()
  } catch {
    return ''
  }
}