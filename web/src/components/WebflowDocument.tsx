type Props = {
  headHtml: string
  bodyHtml: string
  bodyClass?: string
  htmlAttrs?: {
    'data-wf-page'?: string
    'data-wf-site'?: string
    lang?: string
  }
}

/**
 * Renders a Webflow-exported page body while Next owns the document shell.
 * Body scripts (jQuery, webflow.js, GSAP, Lenis, IX) stay in document order
 * so they execute during the initial parse. data-wf-page is copied onto
 * <html> by a boot script at the start of bodyHtml.
 */
export function WebflowDocument({headHtml, bodyHtml, bodyClass, htmlAttrs}: Props) {
  return (
    <>
      <div
        dangerouslySetInnerHTML={{
          __html: headHtml
            .replace(/<title>[\s\S]*?<\/title>/i, '')
            .replace(/<meta[^>]+name=["']description["'][^>]*>/i, ''),
        }}
        style={{display: 'none'}}
        aria-hidden="true"
        suppressHydrationWarning
      />
      <div
        className={bodyClass}
        data-wf-page={htmlAttrs?.['data-wf-page']}
        data-wf-site={htmlAttrs?.['data-wf-site']}
        dangerouslySetInnerHTML={{__html: bodyHtml}}
        suppressHydrationWarning
      />
    </>
  )
}
