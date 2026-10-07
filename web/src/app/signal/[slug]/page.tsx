import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getPost, getPosts, getSiteLists} from '@/lib/site-data'

type Props = {params: Promise<{slug: string}>}

export async function generateStaticParams() {
  const posts = await getPosts()
  return posts.map((p) => ({slug: p.slug}))
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params
  const post = await getPost(slug)
  if (!post) return {title: 'Signal'}
  return {
    title: post.title,
    description: post.description,
  }
}

export default async function PostPage({params}: Props) {
  const {slug} = await params
  const [post, posts, lists] = await Promise.all([
    getPost(slug),
    getPosts(),
    getSiteLists(),
  ])
  if (!post) notFound()

  const page = renderWebflowPage({
    template: 'detail_blog-posts.html',
    lists,
    post,
    otherPosts: posts,
  })

  return (
    <WebflowDocument
      headHtml={page.headHtml}
      bodyHtml={page.bodyHtml}
      bodyClass={page.bodyClass}
      htmlAttrs={page.htmlAttrs}
    />
  )
}