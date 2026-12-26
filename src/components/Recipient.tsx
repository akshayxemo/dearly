import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCheck, Heart, Music2, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import type { Letter } from '../lib/model'
import { api, json } from '../lib/api'
import Brand from './Brand'
import Envelope from './Envelope'

const scenes = ['A little note', 'Just for you', 'Our little things', 'From my heart', 'Little promises', 'At your pace']
const choices = [{ id: 'talk', label: 'I’m open to talking', icon: '♡' }, { id: 'time', label: 'I need a little time', icon: '☾' }, { id: 'heard', label: 'I hear you. Thank you.', icon: '✧' }, { id: 'message', label: 'I’d like to write something', icon: '↗' }]
export default function Recipient({ letter, preview = false, onClose }: { letter: Letter; preview?: boolean; onClose?: () => void }) {
  const [scene, setScene] = useState(0)
  const [opening, setOpening] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(.35)
  const [choice, setChoice] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState<number | null>(null)
  const [requestId] = useState(() => crypto.randomUUID())
  const audio = useRef<HTMLAudioElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isDemo = preview || letter.shareToken === 'demo' || letter._id.startsWith('local-')
  useEffect(() => { document.title = 'A little note for you — Dearly'; return () => { if (timer.current) clearTimeout(timer.current) } }, [])
  useEffect(() => { if (scene > 0) heading.current?.focus(); window.scrollTo({ top: 0, behavior: 'instant' }) }, [scene])
  useEffect(() => { if (audio.current) { audio.current.volume = volume; audio.current.muted = muted } }, [volume, muted])
  useEffect(() => {
    if (photo === null) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setPhoto(null) }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [photo])
  async function toggleAudio() {
    if (!audio.current) return
    if (playing) { audio.current.pause(); setPlaying(false) }
    else { try { await audio.current.play(); setPlaying(true); setError('') } catch { setError('The music couldn’t play. You can still enjoy every word.') } }
  }
  function open() {
    setOpening(true)
    if (letter.musicUrl && audio.current) void audio.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    timer.current = setTimeout(() => { setScene(1); setOpening(false) }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 1100)
  }
  async function reply() {
    setSending(true); setError('')
    try {
      if (!isDemo) await api(`public/${letter.shareToken}/respond`, json({ choice, message, requestId, website: '' }))
      setSent(true)
    } catch (e) { setError((e as Error).message) } finally { setSending(false) }
  }
  return <div className={`recipient theme-${letter.theme}`}>
    <header className="recipient-header wrap"><Brand /><span className="recipient-top-note">{isDemo ? 'A LITTLE PREVIEW OF SOMETHING MEANINGFUL' : 'A LITTLE CORNER OF THE WORLD, JUST FOR YOU'}</span>{onClose ? <button className="icon-button" onClick={onClose} aria-label="Close preview"><X size={20} /></button> : <span className="header-heart"><Heart size={18} strokeWidth={1.2} /></span>}</header>
    {preview && <div className="preview-ribbon">Preview mode · replies won’t be sent</div>}
    <main className={`recipient-main ${scene === 0 ? 'envelope-scene' : ''}`}>
      {scene === 0 ? <div className="envelope-welcome"><span className="eyebrow">SOME FEELINGS DESERVE A LITTLE MORE</span><h1>You’ve got a little <em>heartmail.</em></h1><p>For {letter.recipient}. From someone who cares.</p><div className="recipient-envelope"><Envelope recipient={letter.recipient} onOpen={open} opening={opening} /></div><span className="handwritten">go on, it has your name on it. ♡</span><button className="text-link" onClick={open} disabled={opening}>{opening ? 'Opening your little note…' : 'Open your letter'} <ArrowRight size={15} /></button></div> : <>
        <div className="scene-progress" aria-label={`Part ${scene} of 5`}><span>0{scene} / 05</span><div>{scenes.slice(1).map((_, i) => <button key={i} className={i + 1 <= scene ? 'complete' : ''} onClick={() => setScene(i + 1)} aria-label={`Go to ${scenes[i + 1]}`} aria-current={i + 1 === scene ? 'step' : undefined} />)}</div></div>
        <section className="scene-content" key={scene}>
          {scene === 1 && <><span className="scene-ornament">✧</span><span className="eyebrow">BEFORE ANYTHING ELSE</span><h1 ref={heading} tabIndex={-1}>Hey, <em>{letter.recipient}.</em></h1><p className="letter-prose intro-prose">{letter.intro}</p><p className="handwritten">a small note, with a whole lot of feeling.</p></>}
          {scene === 2 && <><span className="eyebrow">THE LITTLE THINGS WERE NEVER LITTLE</span><h1 ref={heading} tabIndex={-1}>A few of <em>our moments.</em></h1><p className="scene-description">The kind of memories that stay, even on the difficult days.</p>{letter.memories.length ? <div className="memory-gallery">{letter.memories.map((m, i) => <button key={i} className="polaroid" onClick={() => setPhoto(i)} aria-label={`View memory: ${m.caption}`}><img src={m.url} alt={m.caption || `Shared memory ${i + 1}`} loading="lazy" /><span>{m.caption}</span><small>0{i + 1} / {String(letter.memories.length).padStart(2, '0')}</small></button>)}</div> : <div className="empty-memories"><Heart size={38} strokeWidth={1} /><p>Some of our best memories never made it into a photograph.<br />I’m keeping them close all the same.</p></div>}</>}
          {scene === 3 && <><span className="eyebrow">NO EXCUSES. JUST HONEST WORDS.</span><h1 ref={heading} tabIndex={-1}>I’m <em>sorry.</em></h1><div className="apology-paper"><span className="paper-salutation">Dear {letter.recipient},</span>{letter.apology.split(/\n\s*\n/).map((p, i) => <p key={i} className="letter-prose">{p}</p>)}<span className="paper-signature">With a softer heart,<br /><i>{letter.sender}</i><Heart size={17} /></span></div></>}
          {scene === 4 && <><span className="eyebrow">WORDS ARE A START. ACTIONS ARE THE REST.</span><h1 ref={heading} tabIndex={-1}>Less “I’ll try.”<br /><em>More showing up.</em></h1><div className="promise-list">{letter.promises.map((p, i) => <div key={i}><span>0{i + 1}</span><p>{p}</p><Heart size={17} strokeWidth={1} /></div>)}</div><p className="handwritten">the small things. every day.</p></>}
          {scene === 5 && <>{sent ? <div className="reply-success" role="status"><span className="success-heart"><CheckCheck size={34} strokeWidth={1.2} /></span><h1 ref={heading} tabIndex={-1}>{isDemo ? 'A little glimpse of' : 'Your words are'}<br /><em>{isDemo ? 'a new beginning.' : 'in safe hands.'}</em></h1><p>{isDemo ? 'That’s how a reply would feel. This was a preview, so no message was sent.' : 'Your response has been delivered. Thank you for sharing what feels right for you.'}</p><p className="handwritten">take all the time you need. ♡</p></div> : <><span className="eyebrow">THERE’S NO RIGHT ANSWER HERE</span><h1 ref={heading} tabIndex={-1}>In your own time.<br /><em>In your own way.</em></h1><p className="letter-prose closing-prose">{letter.closing}</p>{letter.question && <h2 className="reply-question">{letter.question}</h2>}<div className="reply-choices">{choices.map(c => <button key={c.id} className={choice === c.id ? 'selected' : ''} onClick={() => setChoice(c.id)} aria-pressed={choice === c.id}><span>{c.icon}</span>{c.label}{choice === c.id && <Check size={15} />}</button>)}</div><label className="reply-message">A little more, if you’d like<textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={2000} placeholder="Whatever’s on your heart…" rows={3} /></label>{choice && <button className="button button-primary" disabled={sending || (choice === 'message' && !message.trim())} onClick={reply}>{sending ? 'Sending gently…' : isDemo ? 'Try the reply experience' : 'Send my response'} <ArrowRight size={15} /></button>}<p className="reply-privacy">{isDemo ? 'This is a preview. No response will be sent.' : 'Only the sender can read your response.'}<br />You don’t owe a reply or forgiveness. It’s okay to simply close this page.</p></>}</>}
        </section>
        <div className="scene-navigation"><button className="text-link" onClick={() => setScene(Math.max(0, scene - 1))}><ArrowLeft size={14} /> A little back</button>{scene < 5 && <button className="button button-primary" onClick={() => setScene(scene + 1)}>{scene === 3 ? 'What I want to do differently' : scene === 4 ? 'One last little thing' : 'Keep reading'} <ArrowRight size={15} /></button>}</div>
      </>}
      {error && <p className="error-message" role="alert">{error}</p>}
    </main>
    <footer className="recipient-footer"><Heart size={12} /> made with dearly. felt with the heart.</footer>
    {letter.musicUrl && <div className="music-player">{<audio ref={audio} src={letter.musicUrl} loop preload="none" onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} onError={() => setError('The music isn’t available right now. Your letter is still here.')} />}<Music2 size={15} /><button className="icon-button" aria-label={playing ? 'Pause music' : 'Play music'} onClick={toggleAudio}>{playing ? <Pause size={16} /> : <Play size={16} />}</button><span>{playing ? 'a little soundtrack' : 'your little soundtrack'}</span><button className="icon-button" aria-label={muted ? 'Unmute music' : 'Mute music'} onClick={() => setMuted(!muted)}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}</button><input type="range" min="0" max="1" step="0.05" value={volume} onChange={e => setVolume(Number(e.target.value))} aria-label="Music volume" /></div>}
    {photo !== null && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Memory photograph" onClick={() => setPhoto(null)}><button autoFocus className="icon-button" aria-label="Close photograph" onClick={() => setPhoto(null)}><X /></button><figure><img src={letter.memories[photo].url} alt={letter.memories[photo].caption} /><figcaption>{letter.memories[photo].caption}</figcaption></figure></div>}
  </div>
}
