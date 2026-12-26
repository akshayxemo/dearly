import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Eye, Heart, ImagePlus, Music2, Plus, Save, Trash2, X } from 'lucide-react'
import { letterSchema, sample, themes, type Letter, type LetterInput } from '../lib/model'
import { copyText } from '../lib/api'
import { uploadMedia } from '../lib/media'
import Brand from './Brand'
import Recipient from './Recipient'

const steps = ['The little details', 'The honest words', 'Little promises', 'Memories & music', 'The finishing touches']
const starters = [
  { label: 'I didn’t listen', text: sample.apology },
  { label: 'I let them down', text: 'I’m sorry I didn’t follow through on what I said I would do. I know you were counting on me, and I let you down.\n\nMy intentions don’t change the impact. You deserved someone you could rely on in that moment. I take responsibility for that.\n\nI want to rebuild that trust through what I do next, at a pace that feels right for you.' },
  { label: 'I was a little grumpy', text: 'I’m sorry I let my bad day spill into your day. You weren’t the reason I was upset, and it wasn’t fair to take that out on you.\n\nYou deserved kindness. Instead, I gave you a very unflattering impression of a grumpy houseplant. The joke is on me; the responsibility is too.\n\nNext time I’m overwhelmed, I’ll say so and take a moment to reset. You shouldn’t have to guess what’s going on or carry it for me.' },
]

export default function Editor({ initial, live, onSave }: { initial?: Letter; live: boolean; onSave: (value: LetterInput, existing?: Letter) => Promise<Letter> }) {
  const [draft, setDraft] = useState<Letter>(initial || { ...structuredClone(sample), _id: '', recipient: '', sender: '', theme: (themes.find(t => t.id === new URLSearchParams(location.search).get('theme'))?.id || 'rose') })
  const [step, setStep] = useState(0)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [published, setPublished] = useState<Letter | null>(null)
  const [dirty, setDirty] = useState(false)
  const [existing, setExisting] = useState(initial)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const draftRef = useRef(draft)
  const storageKey = `dearly-editor-${initial?._id || 'new'}`
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey)
      if (raw) { setDraft(JSON.parse(raw)); setDirty(true); setNotice('Your unsaved words are right where you left them.') }
    } catch { /* A blocked storage area does not prevent writing. */ }
  }, [storageKey])
  useEffect(() => { draftRef.current = draft; if (dirty) { try { sessionStorage.setItem(storageKey, JSON.stringify(draft)) } catch { /* Saved explicitly below. */ } } }, [draft, dirty, storageKey])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => { if (step > 0) titleRef.current?.focus() }, [step])
  function update<K extends keyof Letter>(key: K, value: Letter[K]) { setDraft(d => ({ ...d, [key]: value })); setDirty(true); setNotice(''); setError('') }
  async function save(status: 'draft' | 'published') {
    setError(''); setNotice('')
    const result = letterSchema.safeParse({ ...draft, status })
    if (!result.success) { setError(result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(' · ')); return }
    setSaving(true)
    try {
      const saved = await onSave(result.data, existing)
      setDraft(saved); setExisting(saved); setDirty(false); sessionStorage.removeItem(storageKey)
      setNotice(status === 'published' ? 'Your little letter is ready to find its person.' : live ? 'Your words are tucked away safely in Sanity.' : 'Draft saved in this browser. Connect Sanity when you’re ready to share.')
      if (status === 'published') setPublished(saved)
    } catch (e) { setError((e as Error).message) } finally { setSaving(false) }
  }
  async function upload(files: FileList | null, kind: 'image' | 'file') {
    if (!files?.length) return
    setError(''); setUploading(true)
    try {
      if (!live) throw new Error('Connect your private Sanity workspace to upload photos or music. You can explore with the illustrated sample memories for now.')
      if (kind === 'image') {
        if (draft.memories.length + files.length > 10) throw new Error('A little collection, up to 10 photos. Remove one before adding more.')
        const added: Letter['memories'] = []
        for (const file of Array.from(files)) { const asset = await uploadMedia(file, kind); added.push({ ...asset, caption: '' }); update('memories', [...draftRef.current.memories, ...added]) }
      } else {
        if (!/\.mp3$/i.test(files[0].name)) throw new Error('Choose an MP3 file for your soundtrack.')
        const asset = await uploadMedia(files[0], kind)
        setDraft(d => ({ ...d, musicUrl: asset.url, musicAssetRef: asset.assetRef })); setDirty(true)
      }
    } catch (e) { setError((e as Error).message) } finally { setUploading(false) }
  }
  const previewLetter = { ...draft, recipient: draft.recipient || 'you', sender: draft.sender || 'Someone who cares' }
  if (preview) return <div className="preview-overlay"><Recipient letter={previewLetter} preview onClose={() => setPreview(false)} /></div>
  return <div className="editor-page"><header className="site-header wrap"><Brand /><a className="text-link" href="/dashboard"><ArrowLeft size={14} /> Your writing desk</a><button className="button button-outline" onClick={() => setPreview(true)}><Eye size={15} /> Preview</button></header><main className="editor-layout wrap"><aside className="editor-sidebar"><span className="eyebrow">A LITTLE LETTER, FROM YOU</span><h1>Make room<br />for the <em>real.</em></h1><p>Thoughtful beats perfect.<br />Take it one little step at a time.</p><nav aria-label="Letter creation steps">{steps.map((s, i) => <button key={s} className={`${step === i ? 'active' : ''} ${step > i ? 'done' : ''}`} onClick={() => setStep(i)} aria-current={step === i ? 'step' : undefined}><span>{step > i ? <Check size={13} /> : `0${i + 1}`}</span>{s}</button>)}</nav><div className="sidebar-note"><Heart size={19} strokeWidth={1.2} /><p>Write to take responsibility,<br />not to ask for a particular answer.</p></div></aside><section className="editor-content"><div className="editor-step-heading"><span className="eyebrow">STEP 0{step + 1} OF 05</span><span>{live ? 'YOUR PRIVATE SANITY WORKSPACE' : 'SAVED LOCALLY ON THIS DEVICE'}</span></div><h2 ref={titleRef} tabIndex={-1}>{['First, the two of you.', 'Say it from the heart.', 'What comes after sorry?', 'The things that feel like you.', 'Give your feelings a home.'][step]}</h2><p className="editor-intro">{['A name makes a little corner of the internet feel like home.', 'No big speeches. Just honest words and a little vulnerability.', 'Small, specific things you can actually follow through on.', 'A few memories. A meaningful song. The little things they’ll recognise.', 'Choose the mood, then take one last look before sending it on its way.'][step]}</p>
      {step === 0 && <div className="form-fields"><div className="form-row"><label>Their name<input value={draft.recipient} maxLength={60} onChange={e => update('recipient', e.target.value)} placeholder="e.g. Puja, Mum, my favourite human" autoComplete="off" /></label><label>Your name<input value={draft.sender} maxLength={60} onChange={e => update('sender', e.target.value)} placeholder="What they call you" autoComplete="off" /></label></div><label>They’re…<select value={draft.relationship} onChange={e => update('relationship', e.target.value as Letter['relationship'])}>{['Someone I love', 'My partner', 'My friend', 'My family'].map(r => <option key={r}>{r}</option>)}</select></label><label>A title for your little letter<input value={draft.title} maxLength={100} onChange={e => update('title', e.target.value)} /></label><div className="writing-tip"><span>✧</span><p>For a partner, a friend, or someone in your family. There’s more than one kind of love worth showing up for.</p></div></div>}
      {step === 1 && <div className="form-fields"><label>A gentle hello<span className="field-hint">Before you get into it, let them know why they’re here.</span><textarea value={draft.intro} maxLength={1000} rows={3} onChange={e => update('intro', e.target.value)} /></label><div><span className="field-label">A little help finding the words</span><div className="starter-chips">{starters.map(s => <button key={s.label} onClick={() => update('apology', s.text)}>{s.label} <Plus size={12} /></button>)}</div><span className="field-hint">Choosing a starter replaces the apology below.</span></div><label>What happened, and what you’re sorry for<span className="field-hint">Name what you did, acknowledge how it affected them, and own your part.</span><textarea value={draft.apology} maxLength={6000} rows={10} onChange={e => update('apology', e.target.value)} /><span className="character-count">{draft.apology.length} / 6,000</span></label></div>}
      {step === 2 && <div className="form-fields"><div className="promise-editor">{draft.promises.map((p, i) => <label key={i}><span>A LITTLE PROMISE · 0{i + 1}</span><div><textarea value={p} maxLength={300} rows={2} onChange={e => update('promises', draft.promises.map((v, j) => j === i ? e.target.value : v))} /><button className="icon-button" aria-label={`Remove promise ${i + 1}`} disabled={draft.promises.length === 1} onClick={() => update('promises', draft.promises.filter((_, j) => j !== i))}><X size={15} /></button></div></label>)}{draft.promises.length < 6 && <button className="text-link" onClick={() => update('promises', [...draft.promises, ''])}><Plus size={14} /> Add a little promise</button>}</div><label>One last thing you’d like them to know<textarea value={draft.closing} maxLength={1000} rows={4} onChange={e => update('closing', e.target.value)} /></label><label>A question, if you’d like<span className="field-hint">They can choose to reply or take their time. Leave blank for no question heading.</span><input value={draft.question} maxLength={250} onChange={e => update('question', e.target.value)} /></label></div>}
      {step === 3 && <div className="form-fields"><div><span className="field-label">Your little collection of memories <small>{draft.memories.length}/10</small></span><span className="field-hint">The illustrations are placeholders. Keep them, replace them, or go without photos.</span><div className="editor-memory-grid">{draft.memories.map((m, i) => <div key={i} className="editor-memory"><img src={m.url} alt={m.caption || `Memory ${i + 1}`} /><button className="icon-button" aria-label={`Remove memory ${i + 1}`} onClick={() => update('memories', draft.memories.filter((_, j) => j !== i))}><X size={13} /></button><input aria-label={`Caption for memory ${i + 1}`} value={m.caption} maxLength={120} placeholder="A few words about this moment" onChange={e => update('memories', draft.memories.map((item, j) => j === i ? { ...item, caption: e.target.value } : item))} /></div>)}</div><label className={`upload-zone ${uploading ? 'uploading' : ''}`}><ImagePlus size={24} strokeWidth={1.2} /><strong>{uploading ? 'Tucking your memories away…' : 'Add a little memory'}</strong><span>JPEG, PNG or WebP · photos resized gently · up to 10</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading || draft.memories.length >= 10} onChange={e => { void upload(e.target.files, 'image'); e.target.value = '' }} /></label></div><div className="music-upload"><Music2 size={23} strokeWidth={1.2} /><div><h3>A soundtrack, if you’d like.</h3><p>Music starts after they open the envelope. Silence can be lovely, too.</p>{draft.musicUrl ? <><audio controls src={draft.musicUrl} preload="none" /><button className="text-link" onClick={() => { update('musicUrl', ''); update('musicAssetRef', undefined) }}><Trash2 size={13} /> Remove music</button></> : <label className="button button-outline file-button">Choose your MP3<input type="file" accept=".mp3,audio/mpeg" disabled={uploading} onChange={e => { void upload(e.target.files, 'file'); e.target.value = '' }} /></label>}<small>Up to 2.5 MB here. For larger files, use your Sanity Studio.<br />Upload audio you have permission to share.</small></div></div>{!live && <p className="field-hint">Photo and music uploads become available after connecting Sanity. Sample memories work in your preview now.</p>}</div>}
      {step === 4 && <div className="form-fields"><fieldset className="theme-picker"><legend>A feeling for your letter</legend>{themes.map(t => <button key={t.id} className={draft.theme === t.id ? 'selected' : ''} onClick={() => update('theme', t.id)} aria-pressed={draft.theme === t.id}><span style={{ background: t.color }} /><div><strong>{t.name}</strong><small>{t.note}</small></div>{draft.theme === t.id && <Check size={17} />}</button>)}</fieldset><div className={`editor-summary theme-${draft.theme}`}><Heart size={22} strokeWidth={1} /><span>A LITTLE NOTE FOR {draft.recipient || 'SOMEONE SPECIAL'}</span><h3>{draft.title}</h3><i>with heart, {draft.sender || 'you'}</i></div><button className="button button-outline" onClick={() => setPreview(true)}><Eye size={16} /> Experience it through their eyes</button><div className="writing-tip"><span>♡</span><p>{live ? 'Publishing creates an unlisted link anyone holding it can open. You can take it offline by saving it as a draft later.' : 'Your draft lives in this browser. Connect the private Sanity dataset to publish a real share link. The setup guide is in your project’s README.'}</p></div>{live && <button className="button button-primary publish-button" onClick={() => save('published')} disabled={saving || uploading}>{saving ? 'Sending it out with heart…' : draft.status === 'published' ? 'Update published letter' : 'Publish my little letter'} <ArrowUpRight size={16} /></button>}{live && draft.status === 'published' && <button className="text-link" disabled={saving} onClick={() => save('draft')}>Take offline & return to draft</button>}</div>}
      {error && <div className="error-message" role="alert">{error}</div>}{notice && <div className="notice" role="status"><Check size={16} />{notice}</div>}
      <div className="editor-bottom"><button className="text-link" disabled={saving || uploading} onClick={() => save(draft.status)}><Save size={15} />{saving ? 'Saving your words…' : draft.status === 'published' ? 'Save changes' : 'Save draft'}</button><div>{step > 0 && <button className="icon-button" onClick={() => setStep(step - 1)} aria-label="Previous step"><ArrowLeft size={17} /></button>}{step < 4 && <button className="button button-primary" onClick={() => { setStep(step + 1); setError('') }}>A little further <ArrowRight size={15} /></button>}</div></div>
    </section></main>
    {published && <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="published-heading"><div className="publish-card"><button autoFocus className="icon-button modal-close" onClick={() => setPublished(null)} aria-label="Close share dialog"><X size={18} /></button><Heart size={31} strokeWidth={1.1} /><span className="eyebrow">A LITTLE COURAGE, BEAUTIFULLY SENT</span><h2 id="published-heading">Ready to find <em>its person.</em></h2><p>Send it gently. Let them open it in their own time.</p><label>Your personal link<input readOnly value={`${location.origin}/p/${published.shareToken}`} onFocus={e => e.target.select()} /></label><div className="share-buttons"><button className="button button-primary" onClick={() => void copyText(`${location.origin}/p/${published.shareToken}`).then(() => setNotice('Link copied with love.')).catch(() => setNotice('Select the link above and copy it.'))}><Copy size={15} /> Copy link</button><a className="button button-outline" href={`https://wa.me/?text=${encodeURIComponent(`I made a little something for you. No rush — open it whenever you’re ready. ${location.origin}/p/${published.shareToken}`)}`} target="_blank" rel="noreferrer">Share on WhatsApp <ArrowUpRight size={14} /></a></div>{notice && <p role="status">{notice}</p>}<small>Anyone with this link can open your letter.</small></div></div>}
  </div>
}
