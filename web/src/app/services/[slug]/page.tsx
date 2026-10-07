import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getService, getSiteLists} from '@/lib/site-data'

type Props = {params: Promise<{slug: string}>}

export async function generateStaticParams() {
  const lists = await getSiteLists()
  return lists.services.map((s) => ({slug: s.slug}))
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params
  const service = await getService(slug)
  if (!service) return {title: 'Service'}
  return {
    title: service.name,
    description: service.description,
  }
}

export default async function ServicePage({params}: Props) {
  const {slug} = await params
  const [service, lists] = await Promise.all([getService(slug), getSiteLists()])
  if (!service) notFound()

  const page = renderWebflowPage({
    template: 'detail_services.html',
    lists,
    service,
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