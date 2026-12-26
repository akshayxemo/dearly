import { Heart } from 'lucide-react'
export default function Envelope({ recipient, onOpen, opening = false, decorative = false }: { recipient: string; onOpen?: () => void; opening?: boolean; decorative?: boolean }) {
  const inner = <><div className="envelope-letter"><span>A LITTLE NOTE, A LOT OF HEART</span><p>For {recipient},</p><i>Some things are worth<br />putting into words.</i><div className="paper-lines" /></div><div className="envelope-back" /><div className="envelope-flap" /><div className="envelope-front" /><div className="wax-seal"><Heart size={25} strokeWidth={1.15} /></div><span className="envelope-address">a little closer, again.</span></>
  return decorative ? <div className="envelope decorative" aria-hidden="true">{inner}</div> : <button className={`envelope ${opening ? 'is-opening' : ''}`} onClick={onOpen} disabled={opening} aria-label={`Open your letter, ${recipient}`}>{inner}</button>
}
