export type SanityImage = {
  crop?: {top: number; bottom: number; left: number; right: number}
  hotspot?: {x: number; y: number; height: number; width: number}
  asset?: {
    _id?: string
    url?: string
    metadata?: {
      lqip?: string
      dimensions?: {width?: number; height?: number}
    }
  }
} | null

export type Project = {
  _id: string
  brandName: string
  slug: string
  smallDescription?: string
  backgroundBlurColor?: string
  year?: string
  mode?: string
  field?: string
  displayOrder?: number
  featureInMenu?: boolean
  menuOrder?: number
  scopeLabels?: string
  projectStatus?: string
  overview?: string
  outcome?: string
  coverImage?: SanityImage
  profileImage?: SanityImage
  image2?: SanityImage
  image3?: SanityImage
  image4?: SanityImage
  image5?: SanityImage
  services?: Array<{_id: string; name: string; slug: string}>
}

export type Post = {
  _id: string
  title: string
  slug: string
  description?: string
  category?: string
  publishDate?: string
  body?: unknown
  coverImage?: SanityImage
}

export type Service = {
  _id: string
  name: string
  slug: string
  description?: string
  backgroundImage?: SanityImage
}

export type LegalPage = {
  _id: string
  name: string
  slug: string
  lastUpdate?: string
  content?: unknown
}

export type SiteLists = {
  projects: Project[]
  menuProjects: Project[]
  posts: Post[]
  services: Service[]
}