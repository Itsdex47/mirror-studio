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
  // Builder applies width, format, and the document hotspot/crop. Raw asset.url skips all of that.
  try {
    const built = urlFor(source).width(width).fit('max').auto('format').quality(75).url()
    if (built) return built
  } catch {
    // Fall through to the raw CDN url when the source isn't an image object.
  }
  if (
    typeof source === 'object' &&
    source &&
    'asset' in source &&
    source.asset &&
    typeof source.asset === 'object' &&
    'url' in source.asset &&
    typeof source.asset.url === 'string'
  ) {
    return source.asset.url
  }
  return ''
}