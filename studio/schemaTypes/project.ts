import {defineField, defineType} from 'sanity'

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  fields: [
    defineField({
      name: 'brandName',
      title: 'Brand name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'brandName', maxLength: 96},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'profileImage',
      title: 'Profile image',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'smallDescription',
      title: 'Small description',
      type: 'string',
    }),
    defineField({
      name: 'backgroundBlurColor',
      title: 'Background blur color',
      type: 'string',
      description: 'CSS color, e.g. rgba(255, 255, 255, 0.25)',
    }),
    defineField({
      name: 'year',
      title: 'Year',
      type: 'string',
    }),
    defineField({
      name: 'mode',
      title: 'Mode',
      type: 'string',
      options: {
        list: [
          {title: 'Media', value: 'Media'},
          {title: 'Protocol', value: 'Protocol'},
          {title: 'Lab', value: 'Lab'},
        ],
      },
    }),
    defineField({
      name: 'field',
      title: 'Field',
      type: 'string',
    }),
    defineField({
      name: 'displayOrder',
      title: 'Display order',
      type: 'number',
    }),
    defineField({
      name: 'featureInMenu',
      title: 'Feature in menu',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'menuOrder',
      title: 'Menu order',
      type: 'number',
    }),
    defineField({
      name: 'scopeLabels',
      title: 'Scope labels',
      type: 'string',
      description: 'Plain-text scope list as shown on the case page',
    }),
    defineField({
      name: 'services',
      title: 'Services',
      type: 'array',
      of: [{type: 'reference', to: [{type: 'service'}]}],
    }),
    defineField({
      name: 'projectStatus',
      title: 'Project status',
      type: 'string',
    }),
    defineField({
      name: 'overview',
      title: 'Overview',
      type: 'text',
      rows: 5,
    }),
    defineField({
      name: 'outcome',
      title: 'Outcome',
      type: 'text',
      rows: 5,
    }),
    defineField({
      name: 'image2',
      title: 'Image 2 (widescreen)',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'image3',
      title: 'Image 3 (portrait)',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'image4',
      title: 'Image 4 (portrait)',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'image5',
      title: 'Image 5 (widescreen)',
      type: 'image',
      options: {hotspot: true},
    }),
  ],
  orderings: [
    {
      title: 'Display order',
      name: 'displayOrderAsc',
      by: [{field: 'displayOrder', direction: 'asc'}],
    },
  ],
  preview: {
    select: {
      title: 'brandName',
      subtitle: 'smallDescription',
      media: 'coverImage',
    },
  },
})