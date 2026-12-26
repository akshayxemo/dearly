// Copy this file to your portfolio's sanity/dearly-schema.ts, then register it
// in sanity/schema.ts. The Studio configuration must point this workspace at
// the same private `dearly` dataset configured in the Dearly app.
import { defineArrayMember, defineField, defineType } from 'sanity'

export const dearlyApology = defineType({
  name: 'dearlyApology', title: 'Dearly · letters', type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: r => r.required() }),
    defineField({ name: 'recipient', type: 'string', validation: r => r.required() }),
    defineField({ name: 'sender', type: 'string', validation: r => r.required() }),
    defineField({ name: 'relationship', type: 'string', options: { list: ['Someone I love', 'My partner', 'My friend', 'My family'] } }),
    defineField({ name: 'theme', type: 'string', options: { list: ['rose', 'sage', 'midnight'] } }),
    defineField({ name: 'status', type: 'string', options: { list: ['draft', 'published'] }, initialValue: 'draft' }),
    defineField({ name: 'shareToken', type: 'string', readOnly: true, hidden: true }),
    defineField({ name: 'intro', type: 'text', rows: 4 }),
    defineField({ name: 'apology', type: 'text', rows: 10 }),
    defineField({ name: 'promises', type: 'array', of: [defineArrayMember({ type: 'string' })] }),
    defineField({ name: 'closing', type: 'text', rows: 4 }),
    defineField({ name: 'question', type: 'string' }),
    defineField({ name: 'memories', type: 'array', of: [defineArrayMember({ type: 'object', fields: [defineField({ name: 'image', type: 'image', options: { hotspot: true } }), defineField({ name: 'url', type: 'string', hidden: true }), defineField({ name: 'caption', type: 'string' })], preview: { select: { title: 'caption', media: 'image' } } })] }),
    defineField({ name: 'music', type: 'file', options: { accept: 'audio/mpeg,.mp3' } }),
    defineField({ name: 'musicUrl', type: 'string', hidden: true }),
  ],
  preview: { select: { title: 'title', subtitle: 'recipient' } },
})

export const dearlyResponse = defineType({
  name: 'dearlyResponse', title: 'Dearly · replies', type: 'document',
  fields: [
    defineField({ name: 'apology', type: 'reference', to: [{ type: 'dearlyApology' }], readOnly: true }),
    defineField({ name: 'choice', type: 'string', readOnly: true }),
    defineField({ name: 'message', type: 'text', readOnly: true }),
    defineField({ name: 'createdAt', type: 'datetime', readOnly: true }),
  ],
  preview: { select: { title: 'choice', subtitle: 'createdAt' } },
})

export const dearlySoundtrack = defineType({
  name: 'dearlySoundtrack', title: 'Dearly · soundtracks', type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Track name', type: 'string', validation: r => r.required() }),
    defineField({ name: 'mood', title: 'A few words about its mood', type: 'string' }),
    defineField({ name: 'audio', title: 'MP3', type: 'file', options: { accept: 'audio/mpeg,.mp3' }, validation: r => r.required() }),
  ],
  preview: { select: { title: 'title', subtitle: 'mood' } },
})

export const dearlyRate = defineType({
  name: 'dearlyRate', title: 'Dearly · request limits', type: 'document',
  fields: [
    defineField({ name: 'count', type: 'number', readOnly: true }),
    defineField({ name: 'expiresAt', type: 'datetime', readOnly: true }),
  ],
})

export const dearlySchemaTypes = [dearlyApology, dearlyResponse, dearlySoundtrack, dearlyRate]
