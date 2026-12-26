import { z } from 'zod'

const mediaUrl = z.string().max(2000).refine(v => v === '' || /^\/memories\/[a-z-]+\.svg$/.test(v) || /^https:\/\/cdn\.sanity\.io\//.test(v), 'Upload media using Sanity Studio.')
export const letterSchema = z.object({
  title: z.string().trim().min(1).max(100),
  recipient: z.string().trim().min(1).max(60),
  sender: z.string().trim().min(1).max(60),
  relationship: z.enum(['Someone I love', 'My partner', 'My friend', 'My family']),
  theme: z.enum(['rose', 'sage', 'midnight']),
  intro: z.string().trim().min(1).max(1000),
  apology: z.string().trim().min(1).max(6000),
  promises: z.array(z.string().trim().min(1).max(300)).min(1).max(6),
  closing: z.string().trim().min(1).max(1000),
  question: z.string().trim().max(250),
  memories: z.array(z.object({ url: mediaUrl, caption: z.string().max(120), assetRef: z.string().optional() })).max(10),
  musicUrl: mediaUrl.default(''),
  musicAssetRef: z.string().optional(),
  status: z.enum(['draft', 'published']),
})
export type LetterInput = z.infer<typeof letterSchema>
export type Letter = LetterInput & { _id: string; shareToken: string; _updatedAt?: string }
export type Reply = { _id: string; choice: string; message: string; createdAt: string; letterTitle?: string }
export const themes = [
  { id: 'rose', name: 'Rosewater', note: 'A little soft. A little romantic.', color: '#ead4d1' },
  { id: 'sage', name: 'Sunday morning', note: 'Calm, grounded, full of hope.', color: '#d8dfd2' },
  { id: 'midnight', name: 'After hours', note: 'For the things we say under stars.', color: '#44465c' },
] as const
export const sample: Letter = {
  _id: 'demo', shareToken: 'demo', title: 'A little closer, again.', recipient: 'my favourite human', sender: 'Someone who cares',
  relationship: 'Someone I love', theme: 'rose', status: 'draft',
  intro: 'Some things are hard to say out loud. So I made a little corner of the internet, just for you. No distractions. No perfect words. Just me, trying.',
  apology: 'I’m sorry I didn’t listen the way you needed me to. I was so busy finding the right thing to say that I missed what you were actually telling me.\n\nYou deserved patience, presence, and a softer version of me. What happened wasn’t fair to you, and I take responsibility for my part in it.\n\nI can’t undo that moment. But I can acknowledge it, learn from it, and show up differently. You matter far too much for me to leave that unsaid.',
  promises: ['Listen to understand, before I try to explain.', 'Make room for your feelings, even when it’s uncomfortable.', 'Show you I care in the little, everyday things.'],
  closing: 'There’s no deadline on this, and you don’t owe me an answer. I just wanted you to know: I care about us. And I’m here, whenever you’re ready.',
  question: 'What would feel right for you, right now?',
  memories: [{ url: '/memories/coast.svg', caption: 'The days we forgot to check the time.' }, { url: '/memories/coffee.svg', caption: 'Two coffees. A thousand little conversations.' }, { url: '/memories/flowers.svg', caption: 'Finding the beautiful in ordinary things.' }], musicUrl: '',
}
