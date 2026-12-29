import { useEffect, useRef, useState } from 'react'
import type { ProjectImage } from '../lib/projectImages'
import { play } from '../lib/sound'
import { Icon } from './Icon'

/** Full-screen viewer. Arrow keys move between images, Escape closes, and a click zooms. */
export function Lightbox({ images, start, name, onClose }: { images: ProjectImage[]; start: number; name: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [i, setI] = useState(start)
  const [zoom, setZoom] = useState(false)
  const go = (step: number) => { setZoom(false); setI((n) => (n + step + images.length) % images.length); play('tap') }

  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1) }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })
  const image = images[i]
  return (
    <dialog ref={ref} className="lightbox" aria-label={`${name} screenshots`} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-4 py-3 text-ink">
          <p className="min-w-0 truncate"><span className="font-semibold">{name}</span><span className="mx-2 text-body">·</span>{image.label}<span className="ml-3 font-mono text-[0.85rem] text-body">{i + 1} / {images.length}</span></p>
          <button type="button" className="icon-btn" aria-label="Close gallery" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-auto">
          <button type="button" className={`mx-auto grid min-h-full w-full place-items-center p-2 ${zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'}`} aria-label={zoom ? 'Zoom out' : 'Zoom in'} onClick={() => setZoom(!zoom)}>
            <img src={image.src} alt={`${name}: ${image.label}`} className={`rounded-lg object-contain shadow-2xl transition-[max-width,max-height] duration-300 ${zoom ? 'max-h-none max-w-none' : 'max-h-[calc(100dvh-9rem)] max-w-full'}`} />
          </button>
          {images.length > 1 && <>
            <button type="button" className="lb-nav left-3" aria-label="Previous screenshot" onClick={() => go(-1)}><Icon name="left" size={24} /></button>
            <button type="button" className="lb-nav right-3" aria-label="Next screenshot" onClick={() => go(1)}><Icon name="right" size={24} /></button>
          </>}
        </div>
        {images.length > 1 && (
          <div className="flex justify-center gap-2 overflow-x-auto px-4 py-3">
            {images.map((m, k) => <button key={m.src} type="button" aria-label={`Show ${m.label}`} aria-current={k === i} onClick={() => { setI(k); setZoom(false) }} className="thumb shrink-0"><img src={m.src} alt="" loading="lazy" /></button>)}
          </div>
        )}
      </div>
    </dialog>
  )
}

/** A large preview with a strip of thumbnails. Clicking the preview opens the full-screen viewer. */
export function Gallery({ images, name, fallback }: { images: ProjectImage[]; name: string; fallback: React.ReactNode }) {
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  if (!images.length) return <>{fallback}</>
  const image = images[Math.min(i, images.length - 1)]
  return (
    <div>
      <button type="button" className="group relative block w-full overflow-hidden rounded-xl border border-line bg-raise" aria-label={`Open ${name} screenshots full screen`} onClick={() => { play('open'); setOpen(true) }}>
        <img src={image.src} alt={`${name}: ${image.label}`} className="aspect-[16/10] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]" />
        <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1 text-[0.82rem] text-white backdrop-blur"><Icon name="expand" size={15} />{image.label}</span>
      </button>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Screenshots">
          {images.map((m, k) => <button key={m.src} type="button" aria-label={`Show ${m.label}`} aria-current={k === i} onClick={() => { play('tap'); setI(k) }} className="thumb shrink-0"><img src={m.src} alt="" loading="lazy" /></button>)}
        </div>
      )}
      {open && <Lightbox images={images} start={i} name={name} onClose={() => { setOpen(false) }} />}
    </div>
  )
}
