import { useEffect, useState } from 'react'
import { Check, Music2, Upload, VolumeX } from 'lucide-react'
import { api } from '../lib/api'
import type { Letter } from '../lib/model'

type Track = { _id: string; title: string; mood?: string; url: string; assetRef: string }

export default function MusicPicker({ draft, live, uploading, onChange, onUpload }: {
  draft: Letter
  live: boolean
  uploading: boolean
  onChange: (url: string, assetRef?: string) => void
  onUpload: (files: FileList | null) => void
}) {
  const [tracks, setTracks] = useState<Track[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    if (!live) return
    let active = true
    void api<Track[]>('tracks').then(items => { if (active) setTracks(items.filter(t => t.url && t.assetRef)) }).catch(() => { if (active) setError('Couldn’t load your saved tracks. You can still choose no music or upload an MP3.') })
    return () => { active = false }
  }, [live])
  const selectedTrack = tracks.find(t => t.assetRef === draft.musicAssetRef)
  const isUpload = Boolean(draft.musicUrl && !selectedTrack)
  return <div className="soundtrack-picker">
    <div className="soundtrack-heading"><Music2 size={23} strokeWidth={1.2} /><div><h3>Set the little soundtrack.</h3><p>Music is optional. If you choose a track, it starts after they open the envelope.</p></div></div>
    <div className="soundtrack-options">
      <button type="button" className={`soundtrack-option ${!draft.musicUrl ? 'selected' : ''}`} onClick={() => onChange('')} aria-pressed={!draft.musicUrl}><VolumeX size={20} /><span><strong>No music</strong><small>Just your words, beautifully quiet.</small></span>{!draft.musicUrl && <Check size={17} />}</button>
      {tracks.map(track => <button type="button" key={track._id} className={`soundtrack-option ${selectedTrack?._id === track._id ? 'selected' : ''}`} onClick={() => onChange(track.url, track.assetRef)} aria-pressed={selectedTrack?._id === track._id}><Music2 size={20} /><span><strong>{track.title}</strong><small>{track.mood || 'From your saved music library'}</small></span>{selectedTrack?._id === track._id && <Check size={17} />}</button>)}
      {isUpload && <div className="soundtrack-option selected"><Music2 size={20} /><span><strong>Your uploaded MP3</strong><small>Selected for this letter.</small></span><Check size={17} /></div>}
    </div>
    {draft.musicUrl && <audio controls src={draft.musicUrl} preload="none" aria-label="Preview selected soundtrack" />}
    {error && <p className="field-hint" role="alert">{error}</p>}
    {!tracks.length && <p className="field-hint">Your music library is empty. Add reusable MP3s under “Reusable music” in Dearly Studio, or leave this letter silent.</p>}
    <label className="button button-outline file-button"><Upload size={15} />{uploading ? 'Uploading MP3…' : 'Upload an MP3 for this letter'}<input type="file" accept=".mp3,audio/mpeg" disabled={uploading || !live} onChange={e => { onUpload(e.target.files); e.target.value = '' }} /></label>
    <small className="field-hint">Direct uploads: up to 2.5 MB. Add larger files to the Studio music library. Share audio you have permission to use.</small>
    {!live && <p className="field-hint">Connect Sanity to upload a track or use your saved music library.</p>}
  </div>
}
