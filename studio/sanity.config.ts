import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { dearlySchemaTypes } from '../sanity/dearly-schema'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID
const dataset = process.env.SANITY_STUDIO_DATASET || 'dearly'

if (!projectId) throw new Error('Set SANITY_STUDIO_PROJECT_ID in studio/.env before starting Sanity Studio.')

export default defineConfig({
  name: 'dearly',
  title: 'Dearly · Studio',
  projectId,
  dataset,
  plugins: [structureTool({
    structure: S => S.list().title('Dearly').items([
      S.documentTypeListItem('dearlyApology').title('Letters'),
      S.documentTypeListItem('dearlySoundtrack').title('Reusable music'),
      S.documentTypeListItem('dearlyResponse').title('Replies'),
    ]),
  })],
  schema: { types: dearlySchemaTypes },
})
