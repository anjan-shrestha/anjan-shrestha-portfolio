import { headings, pages, site } from '../content'
import { copyEmail, paletteOpen } from '../lib/actions'
import { Icon } from './Icon'

export function Footer() {
  return (
    <footer id="contact" tabIndex={-1} className="border-t border-line outline-none">
      <div className="wrap pt-20 pb-24 lg:py-28">
        <h2 className="max-w-[12ch] text-[clamp(2.8rem,9vw,7rem)] leading-[0.95] font-semibold tracking-[-0.05em]">{headings.contact}</h2>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-fill max-w-full" onClick={() => void copyEmail()}><Icon name="copy" />{site.email}</button>
          <a className="btn" href={`mailto:${site.email}`}>Write an email</a>
          <a className="btn" href={site.github} target="_blank" rel="noreferrer"><Icon name="github" />GitHub</a>
          {site.linkedin && <a className="btn" href={site.linkedin} target="_blank" rel="noreferrer"><Icon name="linkedin" />LinkedIn</a>}
        </div>
        <div className="mt-20 flex flex-wrap justify-between gap-4 text-[0.95rem]">
          <p>{site.name}, {site.location}</p>
          {pages.length > 0 && <nav aria-label="Pages" className="flex flex-wrap gap-x-5 gap-y-2">{pages.map((p) => <a key={p.slug} className="link" href={`/${p.slug}/`}>{p.title}</a>)}</nav>}
          <button type="button" className="link" onClick={() => paletteOpen.set(true)}>Open the command palette. It knows a few secret words</button>
        </div>
      </div>
    </footer>
  )
}
