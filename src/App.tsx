import { useEffect, useState } from 'react'
import { ArrowLeft, Heart } from 'lucide-react'
import { api, json } from './lib/api'
import { letterSchema, sample, type Letter, type LetterInput, type Reply } from './lib/model'
import Landing from './components/Landing'
import Dashboard from './components/Dashboard'
import Editor from './components/Editor'
import Recipient from './components/Recipient'
import Brand from './components/Brand'

const localKey = 'dearly-local-letters-v1'
function localLetters(): Letter[] {
  try { const raw = JSON.parse(localStorage.getItem(localKey) || '[]'); return Array.isArray(raw) ? raw.filter(v => letterSchema.safeParse(v).success && typeof v._id === 'string' && v._id.startsWith('local-')) : [] } catch { return [] }
}
export default function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const [status, setStatus] = useState({ configured: false, authenticated: false })
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [letters, setLetters] = useState<Letter[]>([])
  const [replies, setReplies] = useState<Reply[]>([])
  const [error, setError] = useState('')
  const [recipientLetter, setRecipientLetter] = useState<Letter | null>(null)
  const [recipientError, setRecipientError] = useState('')
  useEffect(() => {
    let cancelled = false
    async function load() {
      if (path === '/' || path === '/p/demo') { setReady(true); return }
      if (path.startsWith('/p/')) {
        const token = path.slice(3)
        if (!/^[a-f0-9]{48}$/.test(token)) { setRecipientError('This little letter couldn’t be found. Please check the complete link with its sender.'); setReady(true); return }
        try { const letter = await api<Letter>(`public/${token}`); if (!cancelled) setRecipientLetter(letter) } catch (e) { if (!cancelled) setRecipientError((e as Error).message) } finally { if (!cancelled) setReady(true) }
        return
      }
      try {
        const s = await api<typeof status>('status'); if (cancelled) return; setStatus(s)
        if (s.configured && s.authenticated) {
          const [l, r] = await Promise.all([api<Letter[]>('letters'), api<Reply[]>('responses')]); if (!cancelled) { setLetters(l); setReplies(r) }
        } else if (!s.configured) setLetters(localLetters())
      } catch (e) { if (!cancelled) setError((e as Error).message) } finally { if (!cancelled) setReady(true) }
    }
    void load(); return () => { cancelled = true }
  }, [path])
  async function login(password: string) {
    setBusy(true); setError('')
    try { await api('login', json({ password })); setStatus(s => ({ ...s, authenticated: true })); const [l, r] = await Promise.all([api<Letter[]>('letters'), api<Reply[]>('responses')]); setLetters(l); setReplies(r) } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  async function logout() { try { await api('logout', json({})); setStatus(s => ({ ...s, authenticated: false })); setLetters([]); setReplies([]) } catch (e) { setError((e as Error).message) } }
  async function save(value: LetterInput, existing?: Letter): Promise<Letter> {
    if (status.configured) {
      if (!status.authenticated) throw new Error('Sign in to your writing desk before saving to Sanity.')
      const saved = await api<Letter>(existing ? `letters/${existing._id}` : 'letters', json(value, existing ? 'PUT' : 'POST'))
      setLetters(v => [saved, ...v.filter(l => l._id !== saved._id)])
      return saved
    }
    if (value.status === 'published') throw new Error('Connect Sanity to publish a share link. You can save a local draft now.')
    const saved: Letter = { ...value, _id: existing?._id || `local-${crypto.randomUUID()}`, shareToken: 'demo', _updatedAt: new Date().toISOString() }
    const updated = [saved, ...letters.filter(l => l._id !== saved._id)]
    try { localStorage.setItem(localKey, JSON.stringify(updated)) } catch { throw new Error('Your browser couldn’t save this draft. Check available storage and browser privacy settings.') }
    setLetters(updated); return saved
  }
  async function remove(id: string) {
    if (status.configured) await api(`letters/${id}`, json({}, 'DELETE'))
    const updated = letters.filter(l => l._id !== id)
    if (!status.configured) localStorage.setItem(localKey, JSON.stringify(updated))
    setLetters(updated)
  }
  if (path === '/') return <Landing />
  if (path === '/p/demo') return <Recipient letter={sample} />
  if (!ready) return <div className="page-loading" role="status"><Brand /><span className="loading-heart">♡</span><p>A little something is on its way…</p></div>
  if (path.startsWith('/p/')) return recipientLetter ? <Recipient letter={recipientLetter} /> : <div className="not-found"><Brand /><Heart size={42} strokeWidth={1} /><h1>A little pause<br />in the <em>post.</em></h1><p>{recipientError}</p><a href="/" className="button button-outline"><ArrowLeft size={15} /> Back to Dearly</a></div>
  const isEditor = path === '/create' || path.startsWith('/edit/')
  if (isEditor && (!status.configured || status.authenticated) && !error) {
    const existing = path.startsWith('/edit/') ? letters.find(l => l._id === path.slice(6)) : undefined
    if (path.startsWith('/edit/') && !existing) return <div className="not-found"><Brand /><h1>This draft isn’t on <em>your desk.</em></h1><p>If it was saved locally, open it in the same browser on the same device.</p><a href="/dashboard" className="button button-primary">Back to your desk</a></div>
    return <Editor initial={existing} live={status.configured && status.authenticated} onSave={save} />
  }
  if (path === '/dashboard' || isEditor) return <Dashboard {...status} letters={letters} replies={replies} onLogin={login} onLogout={logout} onDelete={remove} busy={busy} error={error} />
  return <div className="not-found"><Brand /><Heart size={40} strokeWidth={1} /><h1>A little <em>lost?</em></h1><p>There’s no page here, but there’s always a way back.</p><a href="/" className="button button-primary">Back to Dearly</a></div>
}
