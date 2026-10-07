import type {Metadata} from 'next'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getSiteLists} from '@/lib/site-data'

export const metadata: Metadata = {
  title: 'Signal | Research · Media · Ideas',
}

export default async function SignalPage() {
  const lists = await getSiteLists()
  const page = renderWebflowPage({
    template: 'signal.html',
    lists,
    title: 'Signal | Research · Media · Ideas',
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