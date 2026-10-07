import type {Metadata} from 'next'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getSiteLists} from '@/lib/site-data'

export const metadata: Metadata = {
  title: 'Protocol | Research · IP · Experiments',
}

export default async function ProtocolPage() {
  const lists = await getSiteLists()
  const page = renderWebflowPage({
    template: 'protocol.html',
    lists,
    title: 'Protocol | Research · IP · Experiments',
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