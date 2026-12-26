import { defineCliConfig } from 'sanity/cli'
export default defineCliConfig({
  deployment: { appId: 'b75ty2jtatuvhtf9321x14gb' },
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET || 'dearly',
  },
})
