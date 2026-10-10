import {defineQuery} from 'next-sanity'

const imageFields = `
  crop,
  hotspot,
  asset->{
    _id,
    url,
    metadata { lqip, dimensions }
  }
`

export const projectsQuery = defineQuery(`
  *[_type == "project"] | order(displayOrder asc) {
    _id,
    brandName,
    "slug": slug.current,
    smallDescription,
    backgroundBlurColor,
    year,
    mode,
    field,
    displayOrder,
    featureInMenu,
    menuOrder,
    scopeLabels,
    projectStatus,
    overview,
    outcome,
    "coverImage": coverImage { ${imageFields} },
    "profileImage": profileImage { ${imageFields} },
    "image2": image2 { ${imageFields} },
    "image3": image3 { ${imageFields} },
    "image4": image4 { ${imageFields} },
    "image5": image5 { ${imageFields} },
    services[]->{
      _id,
      name,
      "slug": slug.current
    }
  }
`)

export const menuProjectsQuery = defineQuery(`
  *[_type == "project" && featureInMenu == true] | order(menuOrder asc) {
    _id,
    brandName,
    "slug": slug.current,
    smallDescription,
    "coverImage": coverImage { ${imageFields} },
    "profileImage": profileImage { ${imageFields} }
  }
`)

export const projectBySlugQuery = defineQuery(`
  *[_type == "project" && slug.current == $slug][0] {
    _id,
    brandName,
    "slug": slug.current,
    smallDescription,
    backgroundBlurColor,
    year,
    mode,
    field,
    displayOrder,
    featureInMenu,
    menuOrder,
    scopeLabels,
    projectStatus,
    overview,
    outcome,
    "coverImage": coverImage { ${imageFields} },
    "profileImage": profileImage { ${imageFields} },
    "image2": image2 { ${imageFields} },
    "image3": image3 { ${imageFields} },
    "image4": image4 { ${imageFields} },
    "image5": image5 { ${imageFields} },
    services[]->{
      _id,
      name,
      "slug": slug.current
    }
  }
`)

export const postsQuery = defineQuery(`
  *[_type == "post"] | order(publishDate desc) {
    _id,
    title,
    "slug": slug.current,
    description,
    category,
    publishDate,
    "coverImage": coverImage { ${imageFields} }
  }
`)

export const postBySlugQuery = defineQuery(`
  *[_type == "post" && slug.current == $slug][0] {
    _id,
    title,
    "slug": slug.current,
    description,
    category,
    publishDate,
    body,
    "coverImage": coverImage { ${imageFields} }
  }
`)

export const servicesQuery = defineQuery(`
  *[_type == "service"] | order(name asc) {
    _id,
    name,
    "slug": slug.current,
    description,
    "backgroundImage": backgroundImage { ${imageFields} }
  }
`)

export const serviceBySlugQuery = defineQuery(`
  *[_type == "service" && slug.current == $slug][0] {
    _id,
    name,
    "slug": slug.current,
    description,
    "backgroundImage": backgroundImage { ${imageFields} }
  }
`)

export const legalBySlugQuery = defineQuery(`
  *[_type == "legalPage" && slug.current == $slug][0] {
    _id,
    name,
    "slug": slug.current,
    lastUpdate,
    content
  }
`)

export const siteListsQuery = defineQuery(`{
  "projects": *[_type == "project"] | order(displayOrder asc) {
    _id,
    brandName,
    "slug": slug.current,
    smallDescription,
    backgroundBlurColor,
    year,
    mode,
    field,
    displayOrder,
    featureInMenu,
    menuOrder,
    "coverImage": coverImage { ${imageFields} },
    "profileImage": profileImage { ${imageFields} },
    "image2": image2 { ${imageFields} },
    "image3": image3 { ${imageFields} },
    "image4": image4 { ${imageFields} },
    "image5": image5 { ${imageFields} },
    services[]->{
      _id,
      name,
      "slug": slug.current
    }
  },
  "menuProjects": *[_type == "project" && featureInMenu == true] | order(menuOrder asc) {
    _id,
    brandName,
    "slug": slug.current,
    smallDescription,
    "coverImage": coverImage { ${imageFields} },
    "profileImage": profileImage { ${imageFields} }
  },
  "posts": *[_type == "post"] | order(publishDate desc) {
    _id,
    title,
    "slug": slug.current,
    description,
    category,
    publishDate,
    "coverImage": coverImage { ${imageFields} }
  },
  "services": *[_type == "service"] | order(name asc) {
    _id,
    name,
    "slug": slug.current,
    description,
    "backgroundImage": backgroundImage { ${imageFields} }
  }
}`)