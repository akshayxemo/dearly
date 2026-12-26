import { Heart } from 'lucide-react'
export default function Brand({ footer = false }: { footer?: boolean }) {
  return <a className={`brand ${footer ? 'brand-footer' : ''}`} href="/" aria-label="Dearly home"><span className="brand-mark"><Heart size={16} strokeWidth={1.5} /><span /></span>dearly<span className="brand-period">.</span></a>
}
