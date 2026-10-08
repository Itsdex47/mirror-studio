import type {Metadata} from 'next'
import {SanityLive} from '@/sanity/live'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Mirror Studio | Product, Technology & Media',
    template: '%s | Mirror Studio',
  },
  description:
    'Independent product and technology studio working between strategy, design, engineering and technical media.',
}

export default function RootLayout({children}: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link href="/css/normalize.css" rel="stylesheet" />
        <link href="/css/webflow.css" rel="stylesheet" />
        <link href="/css/mirrorstudio.webflow.css" rel="stylesheet" />
        <link
          href="https://unpkg.com/lenis@1.3.4/dist/lenis.css"
          rel="stylesheet"
        />
        {/* Blocking so the template's `new Lenis()` at the end of body can run. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="https://unpkg.com/lenis@1.3.4/dist/lenis.min.js" />
        <link href="https://fonts.googleapis.com" rel="preconnect" />
        <link
          href="https://fonts.gstatic.com"
          rel="preconnect"
          crossOrigin="anonymous"
        />
        <link href="/images/favicon.png" rel="icon" type="image/png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `!function(o,c){var n=c.documentElement,t=" w-mod-";n.className+=t+"js",("ontouchstart"in o||o.DocumentTouch&&c instanceof DocumentTouch)&&(n.className+=t+"touch")}(window,document);`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              WebFontConfig = { google: { families: ["Space Grotesk:300,400,500,600,700"] } };
            `,
          }}
        />
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="https://ajax.googleapis.com/ajax/libs/webfont/1.6.26/webfont.js" />
      </head>
      <body suppressHydrationWarning>
        {children}
        <SanityLive />
      </body>
    </html>
  )
}