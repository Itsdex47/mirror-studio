import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getLegal, getSiteLists} from '@/lib/site-data'

type Props = {params: Promise<{slug: string}>}

export async function generateStaticParams() {
  return [{slug: 'privacy-policy'}, {slug: 'terms-of-use'}]
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params
  const page = await getLegal(slug)
  if (!page) return {title: 'Legal'}
  return {title: page.name}
}

export default async function LegalPageRoute({params}: Props) {
  const {slug} = await params
  const [legal, lists] = await Promise.all([getLegal(slug), getSiteLists()])
  if (!legal) notFound()

  const page = renderWebflowPage({
    template: 'detail_legal.html',
    lists,
    legal,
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