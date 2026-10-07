import type {Metadata} from 'next'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getSiteLists} from '@/lib/site-data'

export const metadata: Metadata = {
  title: 'Studio | About Mirror',
}

export default async function AboutPage() {
  const lists = await getSiteLists()
  const page = renderWebflowPage({
    template: 'about.html',
    lists,
    title: 'Studio | About Mirror',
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