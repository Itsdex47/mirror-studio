import {hasSanityConfig} from '@/sanity/env'
import {client} from '@/sanity/client'
import {
  legalBySlugQuery,
  postBySlugQuery,
  postsQuery,
  projectBySlugQuery,
  projectsQuery,
  serviceBySlugQuery,
  siteListsQuery,
} from '@/sanity/queries'
import type {LegalPage, Post, Project, Service, SiteLists} from './types'

const emptyLists: SiteLists = {
  projects: [],
  menuProjects: [],
  posts: [],
  services: [],
}

async function fetchQuery<T>(query: string, params: Record<string, unknown> = {}): Promise<T | null> {
  if (!hasSanityConfig) return null
  try {
    return await client.fetch<T>(query, params)
  } catch (error) {
    console.error('Sanity fetch failed', error)
    return null
  }
}

export async function getSiteLists(): Promise<SiteLists> {
  const data = await fetchQuery<SiteLists>(siteListsQuery)
  return {
    projects: data?.projects ?? [],
    menuProjects: data?.menuProjects ?? [],
    posts: data?.posts ?? [],
    services: data?.services ?? [],
  }
}

export async function getProject(slug: string): Promise<Project | null> {
  return fetchQuery<Project>(projectBySlugQuery, {slug})
}

export async function getProjects(): Promise<Project[]> {
  return (await fetchQuery<Project[]>(projectsQuery)) ?? []
}

export async function getPost(slug: string): Promise<Post | null> {
  return fetchQuery<Post>(postBySlugQuery, {slug})
}

export async function getPosts(): Promise<Post[]> {
  return (await fetchQuery<Post[]>(postsQuery)) ?? []
}

export async function getService(slug: string): Promise<Service | null> {
  return fetchQuery<Service>(serviceBySlugQuery, {slug})
}

export async function getLegal(slug: string): Promise<LegalPage | null> {
  return fetchQuery<LegalPage>(legalBySlugQuery, {slug})
}