import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {WebflowDocument} from '@/components/WebflowDocument'
import {renderWebflowPage} from '@/lib/rewrite-html'
import {getProject, getProjects, getSiteLists} from '@/lib/site-data'

type Props = {params: Promise<{slug: string}>}

export async function generateStaticParams() {
  const projects = await getProjects()
  return projects.map((p) => ({slug: p.slug}))
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params
  const project = await getProject(slug)
  if (!project) return {title: 'Project'}
  return {
    title: project.brandName,
    description: project.smallDescription,
  }
}

export default async function ProjectPage({params}: Props) {
  const {slug} = await params
  const [project, projects, lists] = await Promise.all([
    getProject(slug),
    getProjects(),
    getSiteLists(),
  ])
  if (!project) notFound()

  const others = projects.filter((p) => p.slug !== slug)
  const page = renderWebflowPage({
    template: 'detail_project.html',
    lists,
    project,
    otherProjects: others,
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