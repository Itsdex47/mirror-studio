'use client'

/**
 * Live updates require a configured Sanity project + read token.
 * Until those exist, render nothing so the site still builds.
 */
export function SanityLive() {
  return null
}

export async function sanityFetch<const QueryString extends string>({
  query,
  params = {},
}: {
  query: QueryString
  params?: Record<string, unknown>
}) {
  const {client} = await import('./client')
  const data = await client.fetch(query, params)
  return {data}
}