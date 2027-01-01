import { useState } from 'react'
import pages from '../cv-pages.json'
import { site } from '../content'
import { play } from '../lib/sound'
import { Icon } from './Icon'

/**
 * The Resume button. Hovering it, or tabbing to it, opens a large preview of the resume, page by page,
 * so anyone can read it without downloading. Clicking still downloads the PDF.
 * The page images load only the first time the preview is wanted, so they never slow the page down.
 * Run `npm run cv-preview` after replacing the resume PDF to refresh the images.
 */
export function ResumeButton({ className = '', plain = false }: { className?: string; plain?: boolean }) {
  const [wanted, setWanted] = useState(false)
  const want = () => { if (!wanted) setWanted(true) }
  return (
    <div className={`cv-wrap ${className}`} onPointerEnter={want} onFocus={want}>
      <a className={`btn ${plain ? '' : 'btn-fill'} !min-h-10 !px-3.5`} href={site.cv} download aria-describedby={pages.length ? 'cv-peek-title' : undefined} onClick={() => play('select')}>
        <Icon name="file" size={17} />Resume
      </a>
      {pages.length > 0 && (
        <div className="cv-peek" aria-label="Resume preview">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <p id="cv-peek-title" className="mr-auto min-w-0 truncate text-[0.92rem]"><span className="font-semibold text-ink">{site.name}</span> · Resume, {pages.length} {pages.length === 1 ? 'page' : 'pages'}</p>
            <a className="btn !min-h-9 !px-3 text-[0.86rem]" href={site.cv} target="_blank" rel="noreferrer"><Icon name="expand" size={15} />Full size</a>
            <a className="btn btn-fill !min-h-9 !px-3 text-[0.86rem]" href={site.cv} download onClick={() => play('select')}><Icon name="file" size={15} />Download</a>
          </div>
          <div className="cv-pages">
            {pages.map((p, i) => (
              <div key={p.src} className="cv-page" style={{ aspectRatio: `${p.width} / ${p.height}`, '--i': i } as React.CSSProperties}>
                {wanted && <img src={p.src} alt={i === 0 ? `Resume of ${site.name}, page 1` : `Page ${i + 1}`} width={p.width} height={p.height} decoding="async" />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
