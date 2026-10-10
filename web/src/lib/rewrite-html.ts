import {load, type CheerioAPI, type Cheerio} from 'cheerio'
import type {AnyNode, Element} from 'domhandler'
import {toHTML} from '@portabletext/to-html'
import {existsSync, readdirSync, readFileSync} from 'fs'
import path from 'path'
import {imageUrl} from '@/sanity/image'
import type {LegalPage, Post, Project, Service, SiteLists} from './types'

const templatesDir = path.join(process.cwd(), 'src/templates')

const LINK_MAP: Record<string, string> = {
  'index.html': '/',
  'about.html': '/about',
  'work.html': '/work',
  'signal.html': '/signal',
  'protocol.html': '/protocol',
  'contact.html': '/contact',
  'contact/1.html': '/contact',
  'contact/3.html': '/contact',
  'blog/1.html': '/signal',
  'blog/2.html': '/signal',
  'works/1.html': '/work',
  'works/2.html': '/work',
  'legal-pages/privacy-policy.html': '/legal/privacy-policy',
  'legal-pages/terms-of-use.html': '/legal/terms-of-use',
  'detail_project.html': '/work',
  'detail_blog-posts.html': '/signal',
  'detail_services.html': '/work',
  'detail_legal.html': '/legal/privacy-policy',
  '404.html': '/404',
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** CMS "Background blur color" — only allow real color values into a style attr. */
function blurColorStyle(value?: string) {
  if (!value) return ''
  const color = value.trim()
  if (!/^(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,8})$/.test(color)) return ''
  return ` style="background-color: ${color}"`
}

function formatDate(value?: string) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function fillText($el: Cheerio<AnyNode>, value: string) {
  $el.removeClass('w-dyn-bind-empty')
  $el.text(value)
}

function fillImg($el: Cheerio<AnyNode>, src: string, alt = '') {
  if (!src) return
  $el.removeClass('w-dyn-bind-empty')
  $el.attr('src', src)
  if (alt) $el.attr('alt', alt)
}

/** Prefix local Webflow folders so nested routes don't resolve images/ to /work/images/. */
function prefixLocalAssets(value: string) {
  return value.replace(
    /(^|[\s,"'(,])((?:images|videos|fonts|documents|css|js)\/)/g,
    '$1/$2',
  )
}

// Webflow export hyphenates the original asset title. The file on disk keeps the spaces.
let imageNameIndex: Set<string> | null = null
function imageNames() {
  if (!imageNameIndex) {
    const dir = path.join(process.cwd(), 'public/images')
    imageNameIndex = new Set(existsSync(dir) ? readdirSync(dir) : [])
  }
  return imageNameIndex
}

function resolveImageFile(file: string) {
  let decoded = file
  try {
    decoded = decodeURIComponent(file)
  } catch {
    decoded = file
  }
  const names = imageNames()
  if (names.has(decoded)) return decoded
  const spaced = decoded.replace(
    /(_1)([^/]+)\.([a-z0-9]+)$/i,
    (_, marker, title, ext) => `${marker}${title.replace(/-/g, ' ')}.${ext}`,
  )
  if (spaced !== decoded && names.has(spaced)) return spaced
  const prefix = decoded.split('_1')[0]
  const ext = decoded.match(/\.([a-z0-9]+)$/i)?.[1]
  if (!prefix || !ext || !decoded.includes('_1')) return decoded
  const widthOf = (name: string) => Number(name.match(/-p-(\d+)/)?.[1] || 0)
  const variants = [...names]
    .filter((name) => name.startsWith(`${prefix}_1`) && name.toLowerCase().endsWith(`.${ext.toLowerCase()}`))
    .sort((a, b) => widthOf(b) - widthOf(a))
  return variants[0] || decoded
}

function resolveLocalImageUrls(value: string) {
  return value.replace(/(^|[\s,"'(,])\/images\/([^)\s"',]+)/g, (match, lead, file) => {
    const resolved = resolveImageFile(file)
    let decoded = file
    try {
      decoded = decodeURIComponent(file)
    } catch {
      decoded = file
    }
    if (resolved === file || resolved === decoded) return match
    return `${lead}/images/${encodeURI(resolved)}`
  })
}

function rewriteAssetAndLinks($: CheerioAPI) {
  $('[href], [src], [poster], [srcset], [data-src], [data-poster-url], [data-video-urls]').each(
    (_, el) => {
      const $el = $(el)
      for (const attr of [
        'href',
        'src',
        'poster',
        'srcset',
        'data-src',
        'data-poster-url',
        'data-video-urls',
      ] as const) {
        const value = $el.attr(attr)
        if (!value || value.startsWith('http') || value.startsWith('data:') || value.startsWith('mailto:') || value.startsWith('#')) {
          continue
        }
        if (attr === 'href' && LINK_MAP[value]) {
          $el.attr(attr, LINK_MAP[value])
          continue
        }
        const prefixed = value.startsWith('/') ? value : prefixLocalAssets(value)
        const resolved = resolveLocalImageUrls(prefixed)
        if (resolved !== value) $el.attr(attr, resolved)
      }
    },
  )

  $('[style*="videos/"], [style*="images/"], [style*="documents/"]').each((_, el) => {
    const style = $(el).attr('style')
    if (!style) return
    $(el).attr('style', resolveLocalImageUrls(prefixLocalAssets(style)))
  })
}

function clearDynList($: CheerioAPI, listSelector: string) {
  const $list = $(listSelector).first()
  if (!$list.length) return null
  $list.empty()
  $list.closest('.w-dyn-list').find('.w-dyn-empty').remove()
  return $list
}

function fillMenu($: CheerioAPI, lists: SiteLists) {
  const $cases = clearDynList($, '.menu_cases-list.w-dyn-items')
  if ($cases) {
    for (const project of lists.menuProjects) {
      $cases.append(`
        <div role="listitem" class="menu_case-item w-dyn-item">
          <a href="/work/${project.slug}" class="menu_case-block w-inline-block">
            <div class="menu_case-img-wrap">
              <img src="${imageUrl(project.coverImage || project.profileImage, 600)}" loading="lazy" alt="${escapeHtml(project.brandName)}" class="menu_case-img">
            </div>
            <div class="menu_case-infos">
              <div class="menu_case-name">${escapeHtml(project.brandName)}</div>
              <div class="menu_case-desc">${escapeHtml(project.smallDescription || '')}</div>
            </div>
          </a>
        </div>
      `)
    }
  }

  // One post per slider pane. The export has three collection lists, not one list of three.
  $('.menu_blog-list.w-dyn-items').each((i, el) => {
    const post = lists.posts[i]
    const $list = $(el)
    $list.empty()
    $list.closest('.w-dyn-list').find('.w-dyn-empty').remove()
    if (!post) return
    $list.append(`
      <div role="listitem" class="menu_blog-item w-dyn-item">
        <a href="/signal/${post.slug}" class="menu_blog-block w-inline-block">
          <img src="${imageUrl(post.coverImage, 400)}" loading="lazy" alt="${escapeHtml(post.title)}" class="menu_blog-img">
          <div class="menu_blog-text-wrap">
            <p class="menu_blog-text">${escapeHtml(post.title)}</p>
            <div class="menu_blog-arrow-wrap">
              <img loading="lazy" src="/images/arrow-grey-400.svg" alt="arrow link" class="menu_blog-arrow _1">
              <img loading="lazy" src="/images/arrow-grey-400.svg" alt="arrow link" class="menu_blog-arrow _2">
            </div>
          </div>
        </a>
      </div>
    `)
  })
}

function blogCardCompact(post: Post, heading: 'h3' | 'h5' = 'h5') {
  const headingClass =
    heading === 'h3'
      ? 'heading-style-h5 is-tablet-xsmaller'
      : 'heading-style-h6'
  return `
    <div role="listitem" class="blog_item w-dyn-item">
      <a href="/signal/${post.slug}" class="blog_block w-inline-block">
        <div class="blog_content">
          <div class="blog_head-wrap">
            <div class="blog_img-wrap-v2">
              <img src="${imageUrl(post.coverImage, 800)}" loading="lazy" animation="scroll-zoom" alt="${escapeHtml(post.title)}" class="blog_img">
              <div class="blog_tag small">
                <div class="text-style-label-2 no-underline">${escapeHtml(post.category || '')}</div>
              </div>
              <div class="blog_read-wrap-v2"><div class="blog_read">read</div></div>
              <div class="blog_gradient"></div>
            </div>
            <div class="blog_infos-v2">
              <div class="text-color-grey-300">
                <div class="text-style-label is-small">${escapeHtml(formatDate(post.publishDate))}</div>
              </div>
              <${heading} class="${headingClass}">${escapeHtml(post.title)}</${heading}>
            </div>
          </div>
          <div class="line"></div>
          <p class="blog_desc">${escapeHtml(post.description || '')}</p>
          <div class="blog_read-wrap-v3">
            <div class="text-style-label-2 is-large">Read now</div>
          </div>
        </div>
      </a>
    </div>`
}

function fillHomeLists($: CheerioAPI, lists: SiteLists) {
  const $works = clearDynList($, '.works_list.w-dyn-items')
  if ($works) {
    for (const project of lists.projects) {
      $works.append(`
        <div data-w-id="0826fb9b-398e-1510-8d7c-e7796998e30a" role="listitem" class="works_item w-dyn-item">
          <div class="works_card-wrap">
            <a href="/work/${project.slug}" class="works_card w-inline-block">
              <div class="works_label"${blurColorStyle(project.backgroundBlurColor)}>
                <div class="about_label-infos">
                  <img src="${imageUrl(project.profileImage, 120)}" loading="lazy" alt="${escapeHtml(project.brandName)}" class="works_pic">
                  <h4 class="works_name">${escapeHtml(project.brandName)}</h4>
                </div>
                <div class="works_see-text">View project</div>
              </div>
              <img src="${imageUrl(project.coverImage, 1400)}" loading="eager" alt="${escapeHtml(project.brandName)} cover" class="works_image">
            </a>
            <div class="works_infos">
              <div class="works_infos-group">
                <div class="text-color-grey-400">
                  <div animation="year-1" class="text-style-label-2 no-underline">Mode</div>
                </div>
                <div animation="year-2" class="works_info">${escapeHtml(project.mode || '')}</div>
              </div>
              <div class="works_infos-group right">
                <div class="text-color-grey-400">
                  <div animation="service-1" class="text-style-label-2 no-underline">Field</div>
                </div>
                <div animation="service-2" class="works_info">${escapeHtml(project.field || '')}</div>
              </div>
            </div>
          </div>
        </div>
      `)
    }
  }

  // Homepage Signal: one featured card, the rest as compact cards beside it.
  // Oldest publish date is the feature, matching the Webflow collection order.
  const signalPosts = [...lists.posts].sort((a, b) => {
    const aTime = a.publishDate ? Date.parse(a.publishDate) : 0
    const bTime = b.publishDate ? Date.parse(b.publishDate) : 0
    return aTime - bTime
  })
  const [featured, ...sidePosts] = signalPosts

  const $blog = clearDynList($, '.section_blog .blog_list.w-dyn-items')
  if ($blog && featured) {
    $blog.append(`
      <div role="listitem" class="blog_item w-dyn-item">
        <a href="/signal/${featured.slug}" class="blog_block w-inline-block">
          <div class="blog_img-wrap">
            <img src="${imageUrl(featured.coverImage, 1200)}" loading="lazy" animation="scroll-zoom" alt="${escapeHtml(featured.title)}" class="blog_img">
            <div class="blog_tag">
              <div class="text-style-label-2 no-underline">${escapeHtml(featured.category || '')}</div>
            </div>
            <div class="blog_read-wrap"><div class="blog_read">Click to read</div></div>
            <div class="blog_gradient"></div>
          </div>
          <div class="blog_content">
            <div class="blog_title-wrap">
              <h5 class="heading-style-h5">${escapeHtml(featured.title)}</h5>
            </div>
            <div class="line"></div>
            <div class="blog_infos">
              <div class="blog_action">
                <div class="text-color-grey-300">
                  <div class="text-style-label is-small">${escapeHtml(formatDate(featured.publishDate))}</div>
                </div>
                <div class="text-style-label-2 is-large">Read now</div>
              </div>
              <div class="blog_infos-divider"></div>
              <p class="blog_desc">${escapeHtml(featured.description || '')}</p>
            </div>
          </div>
        </a>
      </div>
    `)
  }

  $('.section_blog .hide-mobile-landscape.display-flex .blog_list-v1-2.w-dyn-items').each((_, el) => {
    const $list = $(el)
    $list.empty()
    $list.closest('.w-dyn-list').find('.w-dyn-empty').remove()
    for (const post of sidePosts) $list.append(blogCardCompact(post))
  })

  $('.section_blog .show-mobile-landscape .blog_list-v1-2.w-dyn-items').each((_, el) => {
    const $list = $(el)
    $list.empty()
    $list.closest('.w-dyn-list').find('.w-dyn-empty').remove()
    for (const post of signalPosts) $list.append(blogCardCompact(post))
  })

  // Two stacked lists so the GSAP loop can translate -50% without a jump.
  $('.marquee_list-flex.w-dyn-items').each((i, el) => {
    const $list = $(el)
    $list.empty()
    $list.closest('.w-dyn-list').find('.w-dyn-empty').remove()
    const tag = i === 0 ? 'h4' : 'p'
    for (const service of lists.services) {
      $list.append(`
        <div role="listitem" class="marquee_item w-dyn-item">
          <${tag} class="marquee_heading">${escapeHtml(service.name)}</${tag}>
        </div>
      `)
    }
  })

  const $marqueeText = clearDynList($, '.marquee_text-list.w-dyn-items')
  if ($marqueeText) {
    for (const service of lists.services) {
      $marqueeText.append(`
        <div role="listitem" class="marquee_text-item w-dyn-item">
          <p class="marquee_text-p">${escapeHtml(service.description || service.name)}</p>
        </div>
      `)
    }
  }

  const $serviceBg = clearDynList($, '.services_bg-list.w-dyn-items')
  if ($serviceBg) {
    for (const service of lists.services) {
      $serviceBg.append(`
        <div role="listitem" class="marquee_image w-dyn-item">
          <a href="/services/${service.slug}">
            <img src="${imageUrl(service.backgroundImage, 1400)}" loading="lazy" alt="${escapeHtml(service.name)}" class="services_image">
          </a>
        </div>
      `)
    }
  }
}

function fillWorkPage($: CheerioAPI, lists: SiteLists) {
  const $works = clearDynList($, '.works_list-v3.w-dyn-items')
  if (!$works) return
  for (const project of lists.projects) {
    const imgs = [
      imageUrl(project.coverImage, 1600),
      imageUrl(project.image2, 1600) || imageUrl(project.coverImage, 1600),
      imageUrl(project.image3, 1600) || imageUrl(project.profileImage, 1600),
    ]
    $works.append(`
      <div role="listitem" class="works_item-v3 w-dyn-item">
        <a href="/work/${project.slug}" class="works_block-v3 w-inline-block">
          <div class="works_wrap">
            <div class="works_sticky">
              <div class="container-large full-height">
                <div class="works_item-wrap">
                  <div class="works_item-empty"></div>
                  <div class="works_item-content">
                    <h2 class="heading-style-display is-mobile-smaller">${escapeHtml(project.smallDescription || project.brandName)}</h2>
                    <div class="text-color-grey-400">
                      <div class="text-style-label-2 no-underline is-small">${escapeHtml([project.mode, project.field, project.year].filter(Boolean).join(' · '))}</div>
                    </div>
                  </div>
                    <div class="works_item-label">
                      <div class="works_item-label-in"${blurColorStyle(project.backgroundBlurColor)}>
                      <div class="about_label-infos">
                        <img src="${imageUrl(project.profileImage, 120)}" loading="lazy" alt="${escapeHtml(project.brandName)}" class="works_pic">
                        <div class="works_item-name">${escapeHtml(project.brandName)}</div>
                      </div>
                      <div class="works_see-text">See work</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="works_images">
              <div class="works_image-sticky _1"><div class="works_image-wrap _1"><img loading="eager" src="${imgs[0]}" alt="${escapeHtml(project.brandName)}" class="works_image-v3"></div></div>
              <div class="works_image-sticky _2"><div class="works_image-wrap _2"><img loading="eager" src="${imgs[1]}" alt="${escapeHtml(project.brandName)}" class="works_image-v3"></div></div>
              <div class="works_image-sticky _3"><div class="works_image-wrap _3"><img loading="eager" src="${imgs[2]}" alt="${escapeHtml(project.brandName)}" class="works_image-v3"></div></div>
            </div>
          </div>
        </a>
      </div>
    `)
  }
}

function fillSignalPage($: CheerioAPI, lists: SiteLists) {
  const $blogs = clearDynList($, '.blog_list-v3.w-dyn-items')
  if (!$blogs) return
  for (const post of lists.posts) {
    $blogs.append(`
      <div role="listitem" class="blog_item-v3 w-dyn-item">
        <a href="/signal/${post.slug}" class="blog_block with-gap w-inline-block">
          <div class="blog_img-wrap">
            <img src="${imageUrl(post.coverImage, 1200)}" loading="lazy" animation="scroll-zoom" alt="${escapeHtml(post.title)}" class="blog_img">
            <div class="blog_tag">
              <div class="text-style-label-2 no-underline">${escapeHtml(post.category || '')}</div>
            </div>
            <div class="blog_read-wrap"><div class="blog_read">Click to read</div></div>
            <div class="blog_gradient"></div>
          </div>
          <div class="blog_content-v3">
            <div class="text-color-grey-300">
              <div class="text-style-label is-small">${escapeHtml(formatDate(post.publishDate))}</div>
            </div>
            <div class="blog_content-in">
              <h2 class="heading-style-h5 is-tablet-xsmaller">${escapeHtml(post.title)}</h2>
              <p class="blog_desc">${escapeHtml(post.description || '')}</p>
            </div>
          </div>
        </a>
      </div>
    `)
  }
}

function fillLabeledFields(
  $: CheerioAPI,
  mapping: Record<string, string>,
) {
  $('h2.text-style-label-2, .text-style-label-2.no-underline').each((_, el) => {
    const label = $(el).text().trim().toLowerCase()
    const value = mapping[label]
    if (value === undefined) return
    const $p = $(el).parent().parent().find('p.text-weight-medium').first()
    if ($p.length) fillText($p, value)
  })
}

function fillProjectDetail($: CheerioAPI, project: Project, others: Project[]) {
  const cover = imageUrl(project.coverImage, 1800)
  const profile = imageUrl(project.profileImage, 200)
  const images = [
    cover,
    imageUrl(project.image2, 1600),
    imageUrl(project.image3, 1200),
    imageUrl(project.image4, 1200),
    imageUrl(project.image5, 1600),
  ].filter(Boolean)

  // Eyebrow above brand name
  fillText(
    $('.section_work-header div.heading-style-h3').first(),
    project.smallDescription || project.mode || '',
  )
  fillImg($('.work-header_brand-pic'), profile, project.brandName)
  fillText($('.work-header_brand h1'), project.brandName)
  fillImg($('.section_work-header .work_image').first(), cover, project.brandName)

  fillLabeledFields($, {
    field: project.field || '',
    year: project.year || '',
    scope: project.scopeLabels || '',
    'project status': project.projectStatus || '',
    overview: project.overview || '',
    outcome: project.outcome || '',
  })

  const $workImages = $('.work_image')
  $workImages.each((i, el) => {
    const src = images[i] || images[0]
    if (src) fillImg($(el), src, project.brandName)
  })

  const $others = clearDynList($, '.work-other_list.w-dyn-items')
  if ($others) {
    for (const other of others.slice(0, 1)) {
      $others.append(`
        <div role="listitem" class="work-other_item w-dyn-item">
          <a href="/work/${other.slug}" class="work-other_block w-inline-block">
            <div class="work-other_img-wrap">
              <img src="${imageUrl(other.coverImage, 1400)}" loading="lazy" animation="scroll-zoom" alt="${escapeHtml(other.brandName)}" class="work-other_img">
            </div>
            <div class="work-other_infos">
              <div class="work-other_brand">
                <img src="${imageUrl(other.profileImage, 120)}" loading="lazy" alt="${escapeHtml(other.brandName)}" class="work-other_pic">
                <div class="work-other_brand-name">${escapeHtml(other.brandName)}</div>
              </div>
            </div>
          </a>
        </div>
      `)
    }
  }

  $('title').text(`${project.brandName} | Mirror Studio`)
  $('meta[name="description"]').attr('content', project.smallDescription || '')
}

function portableToHtml(value: unknown) {
  if (!value) return ''
  if (typeof value === 'string') return value
  try {
    return toHTML(value as Parameters<typeof toHTML>[0], {
      components: {
        types: {
          image: ({value: img}) => {
            const src = imageUrl(img, 1400)
            const alt = img?.alt || ''
            return src ? `<img src="${src}" alt="${escapeHtml(alt)}" />` : ''
          },
        },
      },
    })
  } catch {
    return ''
  }
}

function fillPostDetail($: CheerioAPI, post: Post, others: Post[]) {
  fillText($('.post_header-component p.text-style-label-2').first(), formatDate(post.publishDate))
  fillText($('h1.heading-style-h3'), post.title)
  const $dek = $('.post_header-component p').not('.text-style-label-2').first()
  if ($dek.length) fillText($dek, post.description || '')
  fillText($('.post_img-wrap .text-style-label-2').first(), post.category || '')
  fillImg($('.post_img'), imageUrl(post.coverImage, 1600), post.title)

  const bodyHtml = portableToHtml(post.body)
  const $rich = $('.text-rich-text').first()
  if ($rich.length) {
    $rich.removeClass('w-dyn-bind-empty')
    $rich.html(bodyHtml)
  }

  $('title').text(`${post.title} | Mirror Studio`)
  $('meta[name="description"]').attr('content', post.description || '')

  const $related = clearDynList($, '.blog_list-v2.w-dyn-items') || clearDynList($, '.blog_list.w-dyn-items')
  if ($related) {
    for (const other of others.filter((p) => p.slug !== post.slug).slice(0, 3)) {
      $related.append(blogCardCompact(other, 'h3'))
    }
  }
}

function fillServiceDetail($: CheerioAPI, service: Service, projects: Project[]) {
  fillText($('h1'), service.name)
  const $desc = $('.service_component .text-weight-medium p').first()
  if ($desc.length) fillText($desc, service.description || '')
  $('title').text(`${service.name} | Mirror Studio`)
  $('meta[name="description"]').attr('content', service.description || '')

  const related = projects.filter((p) =>
    (p as Project & {services?: Array<{slug: string}>}).services?.some(
      (s) => s.slug === service.slug,
    ),
  )
  const $works = clearDynList($, '.works_list-v2.w-dyn-items')
  if ($works) {
    const list = related.length ? related : projects
    for (const project of list) {
      $works.append(`
        <div role="listitem" class="works_item-v2 w-dyn-item">
          <a href="/work/${project.slug}" class="works_block-v2 w-inline-block">
            <div class="works_img-wrap">
              <img src="${imageUrl(project.coverImage, 1200)}" loading="lazy" animation="scroll-zoom" alt="${escapeHtml(project.brandName)}" class="works_img">
            </div>
            <div class="works_infos-v2">
              <div class="works_brand">
                <img src="${imageUrl(project.profileImage, 120)}" loading="lazy" alt="${escapeHtml(project.brandName)}" class="works_pic">
                <div class="works_name-v2">${escapeHtml(project.brandName)}</div>
              </div>
              <div class="text-style-label-2">See work</div>
            </div>
          </a>
        </div>
      `)
    }
  }
}

function fillLegalDetail($: CheerioAPI, page: LegalPage) {
  fillText($('h1'), page.name)
  fillText($('p.heading-style-h6'), page.lastUpdate ? `Last update: ${formatDate(page.lastUpdate)}` : '')
  const $rich = $('.text-rich-text').first()
  if ($rich.length) {
    $rich.removeClass('w-dyn-bind-empty')
    $rich.html(portableToHtml(page.content))
  }
  $('title').text(`${page.name} | Mirror Studio`)
}

export type RenderOptions = {
  template: string
  lists?: SiteLists
  project?: Project
  post?: Post
  service?: Service
  legal?: LegalPage
  otherProjects?: Project[]
  otherPosts?: Post[]
  title?: string
  description?: string
}

const LENIS_INIT = `const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lenis = new Lenis({
  lerp: 0.1,
  wheelMultiplier: 1,
  infinite: false,
  smoothWheel: !reduceMotion,
});
if (!reduceMotion) {
  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
}
`

function patchRuntimeScripts($: CheerioAPI) {
  $('script').each((_, el) => {
    const code = $(el).html() || ''
    if (!code.trim()) return
    if (code.includes('new Lenis(')) {
      $(el).text(LENIS_INIT)
      return
    }
    if (code.includes('gsap.timeline') || code.includes('gsap.fromTo') || code.includes('gsap.to(')) {
      $(el).text(
        `if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {\n${code}\n}`,
      )
    }
  })
}

/** Layout already loads CSS, webfonts, and Lenis. Keep the IX hide rule and JSON-LD. */
function stripDuplicateHead($: CheerioAPI) {
  $(
    'head link[rel="stylesheet"], head link[rel="preconnect"], head link[rel="icon"], head link[rel="apple-touch-icon"]',
  ).remove()
  $('script[type="application/ld+json"]').each((_, el) => {
    const text = $(el).html() || ''
    if (!text.includes('Nordic')) return
    $(el).text(text.replace(/Nordic™/g, 'Mirror Studio').replace(/Nordic/g, 'Mirror Studio'))
  })
  $('head script').each((_, el) => {
    const type = ($(el).attr('type') || '').toLowerCase()
    if (type === 'application/ld+json') return
    $(el).remove()
  })
}

export function renderWebflowPage(options: RenderOptions) {
  const raw = readFileSync(path.join(templatesDir, options.template), 'utf8')
  const $ = load(raw)

  rewriteAssetAndLinks($)

  if (options.lists) {
    fillMenu($, options.lists)
    if (options.lists.projects.length) {
      $('.navbar_works-number').text(`(${options.lists.projects.length})`)
    }
    if (options.template === 'index.html') fillHomeLists($, options.lists)
    if (options.template === 'work.html') fillWorkPage($, options.lists)
    if (options.template === 'signal.html') fillSignalPage($, options.lists)
    // static pages still get menu CMS lists
    if (
      ['about.html', 'protocol.html', 'contact.html', '404.html'].includes(
        options.template,
      )
    ) {
      // menu already filled
    }
  }

  if (options.project) {
    fillProjectDetail($, options.project, options.otherProjects || [])
  }
  if (options.post) {
    fillPostDetail($, options.post, options.otherPosts || options.lists?.posts || [])
  }
  if (options.service && options.lists) {
    fillServiceDetail($, options.service, options.lists.projects)
  }
  if (options.legal) {
    fillLegalDetail($, options.legal)
  }

  if (options.title) $('title').text(options.title)
  if (options.description) {
    $('meta[name="description"]').attr('content', options.description)
  }

  // Nordic dummy quotes (John Kobe, leather totes, star ratings). Already display:none in the CSS.
  $('.section_testimonials').remove()
  $('.buy-template').remove()

  stripDuplicateHead($)
  patchRuntimeScripts($)

  const headHtml = $('head').html() || ''
  const pageId = $('html').attr('data-wf-page') || ''
  const siteId = $('html').attr('data-wf-site') || ''
  // webflow.js matches IX targets against <html data-wf-page>, not a wrapper div.
  const boot = `<script>document.documentElement.setAttribute("data-wf-page",${JSON.stringify(pageId)});document.documentElement.setAttribute("data-wf-site",${JSON.stringify(siteId)});</script>`
  const bodyHtml = boot + ($('body').html() || '')
  const bodyClass = $('body').attr('class') || ''
  const htmlAttrs = {
    'data-wf-page': $('html').attr('data-wf-page') || '',
    'data-wf-site': $('html').attr('data-wf-site') || '',
    lang: $('html').attr('lang') || 'en',
  }
  const title = $('title').text()
  const description = $('meta[name="description"]').attr('content') || ''

  return {headHtml, bodyHtml, bodyClass, htmlAttrs, title, description}
}

// silence unused Element import lint by referencing type in a noop export
export type __CheerioElement = Element