import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getSiteLists} from '@/lib/site-data'

export default async function HomePage() {
  const lists = await getSiteLists()
  const page = renderWebflowPage({
    template: 'index.html',
    lists,
    title: 'Mirror Studio | Product, Technology & Media',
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