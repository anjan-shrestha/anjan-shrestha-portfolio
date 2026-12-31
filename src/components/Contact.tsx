import { useEffect, useRef, useState, type FormEvent } from 'react'
import { checkContact, MAX_MESSAGE, type ContactErrors, type ContactFields } from '../server/shared'
import { contact, headings, site } from '../content'
import { copyEmail } from '../lib/actions'
import { wave } from '../lib/avatarMood'
import { play } from '../lib/sound'
import { Icon, type IconName } from './Icon'
import { Presence } from './Presence'
import { useZoneTime } from '../lib/clock'
import { Reveal } from './Reveal'

const empty: ContactFields = { name: '', email: '', company: '', topic: '', message: '' }
type State = 'idle' | 'sending' | 'sent' | 'offline' | 'busy'

export function ContactForm() {
  const [f, setF] = useState(empty)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [state, setState] = useState<State>('idle')
  const form = useRef<HTMLFormElement>(null), trap = useRef<HTMLInputElement>(null), done = useRef<HTMLDivElement>(null)
  const id = useRef('')
  useEffect(() => { if (state === 'sent') done.current?.focus() }, [state])

  const show = (found: ContactErrors) => {
    setErrors(found); play('error')
    const first = Object.keys(empty).find((k) => found[k as keyof ContactFields])
    form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (state === 'sending') return
    const found = checkContact(f)
    if (Object.keys(found).length) return show(found)
    // Kept until the message is sent or changed, so pressing Send again cannot deliver it twice.
    id.current ||= Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')
    setErrors({}); setState('sending'); play('send')
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, website: trap.current?.value, id: id.current }), signal: AbortSignal.timeout(20_000) })
      const body = (res.headers.get('content-type')?.includes('json') ? await res.json() : {}) as { ok?: boolean; errors?: ContactErrors }
      if (res.ok && body.ok) { setState('sent'); setF(empty); id.current = ''; play('success'); wave(); return }
      if (body.errors) { setState('idle'); return show(body.errors) }
      setState(res.status === 429 ? 'busy' : 'offline')
    } catch { setState('offline') }
    play('error')
  }
  const mail = `mailto:${site.email}?subject=${encodeURIComponent(`${f.topic || 'Portfolio message'}: ${f.name}`)}&body=${encodeURIComponent(`${f.message}\n\n${f.name}${f.company ? `\n${f.company}` : ''}\n${f.email}`)}`
  const set = (k: keyof ContactFields) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); id.current = ''; if (errors[k]) setErrors({ ...errors, [k]: undefined }) }
  const props = (k: keyof ContactFields) => ({ name: k, value: f[k], onChange: set(k), 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `contact-${k}` : undefined, className: 'field' })
  const problem = (k: keyof ContactFields) => errors[k] && <span id={`contact-${k}`} className="mt-1 block text-[0.92rem] text-bad">{errors[k]}</span>
  const optional = <span className="text-body"> (optional)</span>

  if (state === 'sent') return (
    <div ref={done} tabIndex={-1} role="status" className="pop-in grid h-full min-h-[380px] content-center justify-items-start gap-4 outline-none">
      <span className="grid size-14 place-items-center rounded-full bg-fill text-on-fill"><Icon name="check" size={28} /></span>
      <p className="text-[1.6rem] font-semibold tracking-tight text-ink">Message sent</p><p className="max-w-[44ch]">{contact.thanks}</p>
      <button type="button" className="btn mt-2" onClick={() => setState('idle')}>Write another</button>
    </div>
  )
  return (
    <form ref={form} onSubmit={(e) => void submit(e)} noValidate className="grid gap-5" aria-label="Contact form">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-ink">Your name<input {...props('name')} autoComplete="name" maxLength={100} required />{problem('name')}</label>
        <label className="text-ink">Your email<input {...props('email')} type="email" autoComplete="email" maxLength={200} required />{problem('email')}</label>
        <label className="text-ink">Company{optional}<input {...props('company')} autoComplete="organization" maxLength={120} />{problem('company')}</label>
        <label className="text-ink">What is it about?{optional}
          <select {...props('topic')}><option value="">Choose a reason</option>{contact.topics.map((t) => <option key={t}>{t}</option>)}</select>{problem('topic')}</label>
      </div>
      <label className="text-ink">Message<textarea {...props('message')} rows={6} maxLength={MAX_MESSAGE} required className="field field-sizing-content min-h-52 resize-y py-2.5" />{problem('message')}</label>
      {/* Hidden from people. Bots fill it in and are ignored. */}
      <div className="absolute -left-[9999px]" aria-hidden><label>Website<input ref={trap} name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {(state === 'offline' || state === 'busy') && (
        <div role="alert" className="rounded-xl border border-line bg-raise p-4 text-ink">
          <p>{state === 'busy' ? 'Too many messages were sent just now. Try again in a few minutes, or send this one from your own email.' : 'Your message was not sent. It is still here, so you can try again or send it from your own email.'}</p>
          <a className="link mt-2 inline-block" href={mail}>Open it in my email app</a>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3"><button className="btn btn-fill" disabled={state === 'sending'}><Icon name="mail" />{state === 'sending' ? 'Sending' : 'Send message'}</button><p className="text-[0.92rem]">Your details are used only to reply to you.</p></div>
    </form>
  )
}

/** The time where you are. Filled in by the browser, so it is always the visitor's real moment and never the time the page was built. */
export function LocalTime() {
  const now = useZoneTime(contact.timeZone)
  return <time suppressHydrationWarning>{now?.time ?? '\u00a0'}</time>
}

/** A short, readable form of a profile link, e.g. "@name". */
export function handle(url: string) {
  try {
    const u = new URL(url)
    const path = u.pathname.replace(/\/+$/, '').split('/').filter(Boolean)
    // LinkedIn adds a number to most profile addresses, e.g. /in/anjan-shrestha-582496310. The name alone reads better.
    if (/linkedin\./.test(u.hostname)) return path.length ? `in/${path.slice(-1)[0].replace(/-\d{5,}$/, '')}` : 'LinkedIn'
    return path.length ? `@${path[0]}` : u.hostname.replace(/^www\./, '')
  } catch { return url }
}

type Channel = { label: string; text: string; href: string; icon: IconName; download?: boolean }
export const channels = (): Channel[] => [
  ...(site.linkedin ? [{ label: 'LinkedIn', text: handle(site.linkedin), href: site.linkedin, icon: 'linkedin' as const }] : []),
  ...(site.instagram ? [{ label: 'Instagram', text: handle(site.instagram), href: site.instagram, icon: 'instagram' as const }] : []),
  ...(site.github ? [{ label: 'GitHub', text: handle(site.github), href: site.github, icon: 'github' as const }] : []),
  ...(site.cv ? [{ label: 'Resume', text: 'Download PDF', href: site.cv, icon: 'file' as const, download: true }] : []),
]

/** Where you are, the time there, and whether you are likely to reply soon. */
function Clock() {
  const now = useZoneTime(contact.timeZone)
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-raise text-accent"><Icon name="clock" size={22} /></span>
      <div className="min-w-0">
        <p className="font-mono text-[1.5rem] leading-none text-ink" suppressHydrationWarning>{now?.time ?? '\u00a0'}</p>
        <p className="mt-1.5 text-[0.92rem]" suppressHydrationWarning>{site.location}{now && ` · ${now.offset}`}</p>
        <p className="mt-0.5 text-[0.92rem] text-ink" suppressHydrationWarning>{!now ? '\u00a0' : now.awake ? 'Working hours here. I usually reply the same day.' : 'It is night here. I will reply in the morning.'}</p>
      </div>
    </div>
  )
}

export function Contact() {
  const links = channels()
  return (
    <section id="contact" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left" className="max-w-[60ch]">
        <p className="eyebrow">Contact</p>
        <h2 className="title mt-4">{headings.contact}</h2>
        <p className="mt-5 text-[1.1rem]">{contact.intro}</p>
        <p className="mt-5 inline-flex items-center gap-2.5 rounded-full border border-line bg-card py-1.5 pr-4 pl-1.5 text-[0.94rem] text-ink">
          <span className="relative"><img src="/images/nav-portrait.webp" alt="" width={28} height={28} className="size-7 rounded-full object-cover" /><Presence /></span>{site.status}
        </p>
      </Reveal>
      <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.25fr] lg:gap-8">
        <Reveal side="left" className="grid content-start gap-4">
          <div className="card p-5 sm:p-6">
            <p className="flex items-center gap-2 text-[0.8rem] tracking-widest uppercase"><Icon name="mail" size={16} />Email, the quickest way</p>
            <p className="mt-2 text-[clamp(1.15rem,2.4vw,1.45rem)] font-semibold break-all text-ink">{site.email}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="btn btn-fill" href={`mailto:${site.email}`}><Icon name="mail" size={17} />Write an email</a>
              <button type="button" className="btn" onClick={() => void copyEmail()} aria-label={`Copy email address ${site.email}`}><Icon name="copy" size={17} />Copy</button>
            </div>
          </div>
          {links.length > 0 && <ul className="grid gap-3 sm:grid-cols-2" aria-label="Find me elsewhere">
            {links.map((c) => (
              <li key={c.label}><a href={c.href} {...(c.download ? { download: true } : { target: '_blank', rel: 'noreferrer' })} onClick={() => play('tap')}
                className="card group flex h-full items-center gap-3 p-4 transition-colors hover:border-edge">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-raise text-ink transition-colors group-hover:text-accent"><Icon name={c.icon} size={20} /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{c.label}</span><span className="block truncate text-[0.9rem]">{c.text}</span></span>
                <span className="text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"><Icon name="arrow" size={16} /></span>
              </a></li>
            ))}
          </ul>}
          <Clock />
        </Reveal>
        <Reveal side="right"><div className="card h-full p-6 sm:p-8">
          <h3 className="text-[1.35rem] font-semibold tracking-tight">Send a message</h3>
          <p className="mt-1 mb-6 text-[0.95rem]">It comes straight to my inbox.</p>
          <ContactForm />
        </div></Reveal>
      </div>
    </section>
  )
}
