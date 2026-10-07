import type {Metadata} from 'next'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getSiteLists} from '@/lib/site-data'

export const metadata: Metadata = {
  title: 'Contact Mirror Studio',
}

export default async function ContactPage() {
  const lists = await getSiteLists()
  const page = renderWebflowPage({
    template: 'contact.html',
    lists,
    title: 'Contact Mirror Studio | Get in Touch with Our Team',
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