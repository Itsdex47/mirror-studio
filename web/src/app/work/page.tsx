import type {Metadata} from 'next'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getSiteLists} from '@/lib/site-data'

export const metadata: Metadata = {
  title: 'Lab | Design · Build · Ship',
}

export default async function WorkPage() {
  const lists = await getSiteLists()
  const page = renderWebflowPage({
    template: 'work.html',
    lists,
    title: 'Lab | Design · Build · Ship',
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