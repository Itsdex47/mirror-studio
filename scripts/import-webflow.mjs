#!/usr/bin/env node
/**
 * Import Webflow CMS CSV exports into Sanity.
 *
 * Requires:
 *   SANITY_PROJECT_ID / NEXT_PUBLIC_SANITY_PROJECT_ID
 *   SANITY_DATASET / NEXT_PUBLIC_SANITY_DATASET
 *   SANITY_API_WRITE_TOKEN  (Editor or Admin token)
 *
 * Usage:
 *   node scripts/import-webflow.mjs
 */
import {createClient} from '@sanity/client'
import {parse} from 'csv-parse/sync'
import {readFileSync, existsSync} from 'fs'
import path from 'path'
import {fileURLToPath} from 'url'
import {JSDOM} from 'jsdom'
import {config as loadEnv} from 'dotenv'
import {randomUUID} from 'crypto'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

loadEnv({path: path.join(root, '.env')})
loadEnv({path: path.join(root, 'web', '.env.local')})
loadEnv({path: path.join(root, 'studio', '.env')})

const projectId =
  process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset =
  process.env.SANITY_DATASET ||
  process.env.NEXT_PUBLIC_SANITY_DATASET ||
  'production'
const token = process.env.SANITY_API_WRITE_TOKEN

if (!projectId || !token) {
  console.error(
    'Missing SANITY_PROJECT_ID / NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_WRITE_TOKEN',
  )
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  token,
  apiVersion: '2025-10-07',
  useCdn: false,
})

const contentDir = path.join(root, 'content', 'webflow')

function readCsv(filename) {
  const full = path.join(contentDir, filename)
  if (!existsSync(full)) throw new Error(`Missing CSV: ${full}`)
  return parse(readFileSync(full, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
  })
}

function parseBool(value) {
  return String(value).toLowerCase() === 'true'
}

function parseDate(value) {
  if (!value) return undefined
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return undefined
  return d.toISOString().slice(0, 10)
}

function key() {
  return randomUUID().replace(/-/g, '').slice(0, 12)
}

function textSpans(text, marks = []) {
  if (!text) return []
  return [{_type: 'span', _key: key(), text, marks}]
}

function block(style, children, listItem) {
  const b = {
    _type: 'block',
    _key: key(),
    style: style || 'normal',
    markDefs: [],
    children,
  }
  if (listItem) b.listItem = listItem
  return b
}

/** Lightweight HTML → Portable Text (h2–h4, p, ul/ol, strong/em, links). */
function htmlToPortableText(html) {
  if (!html) return []
  const dom = new JSDOM(`<body>${html}</body>`)
  const body = dom.window.document.body
  const blocks = []

  function inline(node, marks = []) {
    const out = []
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        const text = child.textContent || ''
        if (text) out.push(...textSpans(text, marks))
        return
      }
      if (child.nodeType !== 1) return
      const tag = child.tagName.toLowerCase()
      if (tag === 'strong' || tag === 'b') {
        out.push(...inline(child, [...marks, 'strong']))
      } else if (tag === 'em' || tag === 'i') {
        out.push(...inline(child, [...marks, 'em']))
      } else if (tag === 'code') {
        out.push(...inline(child, [...marks, 'code']))
      } else if (tag === 'a') {
        const href = child.getAttribute('href') || ''
        const markKey = key()
        const markDefs = [{_type: 'link', _key: markKey, href}]
        const spans = inline(child, [...marks, markKey])
        // Attach markDefs onto the enclosing block later via side channel
        spans.forEach((s) => {
          s.__markDefs = markDefs
        })
        out.push(...spans)
      } else if (tag === 'br') {
        out.push(...textSpans('\n', marks))
      } else {
        out.push(...inline(child, marks))
      }
    })
    return out
  }

  function pushBlock(style, el, listItem) {
    const children = inline(el)
    if (!children.length) return
    const markDefs = []
    const seen = new Set()
    children.forEach((c) => {
      if (c.__markDefs) {
        c.__markDefs.forEach((m) => {
          if (!seen.has(m._key)) {
            seen.add(m._key)
            markDefs.push(m)
          }
        })
        delete c.__markDefs
      }
    })
    const b = block(style, children, listItem)
    b.markDefs = markDefs
    blocks.push(b)
  }

  body.childNodes.forEach((node) => {
    if (node.nodeType !== 1) return
    const tag = node.tagName.toLowerCase()
    if (tag === 'h2') pushBlock('h2', node)
    else if (tag === 'h3') pushBlock('h3', node)
    else if (tag === 'h4') pushBlock('h4', node)
    else if (tag === 'p' || tag === 'div') pushBlock('normal', node)
    else if (tag === 'blockquote') pushBlock('blockquote', node)
    else if (tag === 'ul') {
      node.querySelectorAll(':scope > li').forEach((li) => pushBlock('normal', li, 'bullet'))
    } else if (tag === 'ol') {
      node.querySelectorAll(':scope > li').forEach((li) => pushBlock('normal', li, 'number'))
    } else {
      pushBlock('normal', node)
    }
  })

  return blocks
}

const imageCache = new Map()

async function uploadImageFromUrl(url, filenameHint) {
  if (!url) return undefined
  if (imageCache.has(url)) return imageCache.get(url)

  const res = await fetch(url)
  if (!res.ok) {
    console.warn(`Failed to download image ${url}: ${res.status}`)
    return undefined
  }
  const contentType = res.headers.get('content-type') || 'image/jpeg'
  const buffer = Buffer.from(await res.arrayBuffer())
  const ext = contentType.includes('png')
    ? 'png'
    : contentType.includes('webp')
      ? 'webp'
      : 'jpg'
  const filename =
    (filenameHint || 'image').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() +
    `.${ext}`

  const asset = await client.assets.upload('image', buffer, {
    filename,
    contentType,
  })
  const image = {
    _type: 'image',
    asset: {_type: 'reference', _ref: asset._id},
  }
  imageCache.set(url, image)
  console.log(`  uploaded ${filename}`)
  return image
}

async function importServices(rows) {
  const bySlug = new Map()
  for (const row of rows) {
    const slug = row.Slug
    console.log(`Service: ${row.Name}`)
    const backgroundImage = await uploadImageFromUrl(
      row['Background image'],
      `${slug}-bg`,
    )
    const doc = {
      _type: 'service',
      name: row.Name,
      slug: {_type: 'slug', current: slug},
      description: row.Description || '',
      backgroundImage,
    }
    const created = await client.create(doc)
    bySlug.set(slug, created._id)
  }
  return bySlug
}

async function importProjects(rows, serviceIds) {
  for (const row of rows) {
    const slug = row.Slug
    console.log(`Project: ${row['Brand name']}`)
    const serviceSlugs = String(row['Scope provided'] || '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)

    const doc = {
      _type: 'project',
      brandName: row['Brand name'],
      slug: {_type: 'slug', current: slug},
      coverImage: await uploadImageFromUrl(row['Cover image'], `${slug}-cover`),
      profileImage: await uploadImageFromUrl(
        row['Profile image'],
        `${slug}-profile`,
      ),
      smallDescription: row['Small description'] || '',
      backgroundBlurColor: row['Background blur color'] || '',
      year: row.Year || '',
      mode: row.Mode || '',
      field: row.Field || '',
      displayOrder: Number(row['Display order'] || 0) || 0,
      featureInMenu: parseBool(row['Feature in menu']),
      menuOrder: row['Menu order'] ? Number(row['Menu order']) : undefined,
      scopeLabels: row['(CASE) Scope [Plain text]'] || '',
      projectStatus: row['Project status'] || '',
      overview: row['(CASE) Overview'] || '',
      outcome: row['(CASE) Outcome'] || '',
      image2: await uploadImageFromUrl(
        row['(CASE) Image 2 [widescreen]'],
        `${slug}-2`,
      ),
      image3: await uploadImageFromUrl(
        row['(CASE) Image 3 [portrait]'],
        `${slug}-3`,
      ),
      image4: await uploadImageFromUrl(
        row['(CASE) Image 4 [portrait]'],
        `${slug}-4`,
      ),
      image5: await uploadImageFromUrl(
        row['(CASE) Image 5 [widescreen]'],
        `${slug}-5`,
      ),
      services: serviceSlugs
        .filter((s) => serviceIds.has(s))
        .map((s) => ({
          _type: 'reference',
          _ref: serviceIds.get(s),
          _key: s,
        })),
    }
    await client.create(doc)
  }
}

async function importPosts(rows) {
  for (const row of rows) {
    const slug = row.Slug
    console.log(`Post: ${row.Title}`)
    const doc = {
      _type: 'post',
      title: row.Title,
      slug: {_type: 'slug', current: slug},
      coverImage: await uploadImageFromUrl(row['Cover image'], `${slug}-cover`),
      description: row.Description || '',
      category: row.Category || '',
      publishDate: parseDate(row['Publish date']),
      body: htmlToPortableText(row.Content),
    }
    await client.create(doc)
  }
}

async function importLegal(rows) {
  for (const row of rows) {
    const slug = row.Slug
    console.log(`Legal: ${row.Name}`)
    const doc = {
      _type: 'legalPage',
      name: row.Name,
      slug: {_type: 'slug', current: slug},
      lastUpdate: parseDate(row['Last update']),
      content: htmlToPortableText(row.Content),
    }
    await client.create(doc)
  }
}

async function countType(type) {
  return client.fetch(`count(*[_type == $type])`, {type})
}

async function main() {
  console.log(`Importing into ${projectId}:${dataset}`)

  const services = readCsv(
    'Mirror Studio - Services - 6a71ee9fad05a2a30313b975.csv',
  )
  const projects = readCsv(
    'Mirror Studio - Projects - 6a71ee9fad05a2a30313b9ba.csv',
  )
  const posts = readCsv(
    'Mirror Studio - Blog posts - 6a71ee9fad05a2a30313b997.csv',
  )
  const legal = readCsv(
    'Mirror Studio - Legal pages - 6a71ee9fad05a2a30313b9de.csv',
  )

  let serviceIds = new Map()
  if ((await countType('service')) === 0) {
    serviceIds = await importServices(services)
  } else {
    console.log('Services already present — loading refs by slug')
    const existing = await client.fetch(
      `*[_type == "service"]{ _id, "slug": slug.current }`,
    )
    for (const s of existing) serviceIds.set(s.slug, s._id)
  }

  if ((await countType('project')) === 0) {
    await importProjects(projects, serviceIds)
  } else {
    console.log('Projects already present — skipping')
  }

  if ((await countType('post')) === 0) {
    await importPosts(posts)
  } else {
    console.log('Posts already present — skipping')
  }

  if ((await countType('legalPage')) === 0) {
    await importLegal(legal)
  } else {
    console.log('Legal pages already present — skipping')
  }

  console.log('Done.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})