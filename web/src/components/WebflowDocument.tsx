import Script from 'next/script'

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
 * Head tags from the template (styles, webfont bootstrap) are injected as HTML.
 */
export function WebflowDocument({headHtml, bodyHtml, bodyClass, htmlAttrs}: Props) {
  return (
    <>
      <div
        // Template <head> extras (Webflow CSS already also linked from layout).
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
      <Script src="https://unpkg.com/lenis@1.3.4/dist/lenis.min.js" strategy="afterInteractive" />
      <Script src="/js/webflow.js" strategy="afterInteractive" />
      <Script id="lenis-init" strategy="afterInteractive">
        {`
          (function () {
            function init() {
              if (typeof Lenis === 'undefined') return;
              var lenis = new Lenis();
              function raf(time) {
                lenis.raf(time);
                requestAnimationFrame(raf);
              }
              requestAnimationFrame(raf);
            }
            if (document.readyState === 'complete') init();
            else window.addEventListener('load', init);
          })();
        `}
      </Script>
    </>
  )
}