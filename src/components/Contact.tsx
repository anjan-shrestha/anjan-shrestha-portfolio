import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { checkContact, MAX_MESSAGE, type ContactErrors, type ContactFields } from '../server/shared'
import { contact, headings, site } from '../content'
import { copyEmail } from '../lib/actions'
import { wave } from '../lib/avatarMood'
import { play } from '../lib/sound'
import { Icon } from './Icon'
import { DotField } from './lab/DotField'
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
    <motion.div ref={done} tabIndex={-1} role="status" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="grid h-full min-h-[380px] content-center justify-items-start gap-4 outline-none">
      <span className="grid size-14 place-items-center rounded-full bg-fill text-on-fill"><Icon name="check" size={28} /></span>
      <p className="text-[1.6rem] font-semibold tracking-tight text-ink">Message sent</p><p className="max-w-[44ch]">{contact.thanks}</p>
      <button type="button" className="btn mt-2" onClick={() => setState('idle')}>Write another</button>
    </motion.div>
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

const clock = () => new Intl.DateTimeFormat('en-GB', { timeZone: contact.timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date())
export function LocalTime() {
  const [now, setNow] = useState(clock)
  useEffect(() => { const id = setInterval(() => setNow(clock()), 15_000); return () => clearInterval(id) }, [])
  // The server and the browser can be a minute apart, so the clock text may differ on first load.
  return <time suppressHydrationWarning>{now}</time>
}

export function Contact() {
  const row = 'flex min-h-11 items-center gap-3 text-ink'
  return (
    <section id="contact" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <Reveal side="left" className="flex flex-col">
          <h2 className="title max-w-[12ch]">{headings.contact}</h2>
          <p className="mt-5 max-w-[46ch] text-[1.1rem]">{contact.intro}</p>
          <div className="mt-7 grid justify-items-start">
            <button type="button" className={`${row} max-w-full text-left hover:text-accent`} onClick={() => void copyEmail()} aria-label={`Copy email address ${site.email}`}><Icon name="copy" /><span className="min-w-0 break-words">{site.email}</span></button>
            <p className={row}><Icon name="pin" />{site.location}</p>
            <p className={row}><Icon name="clock" /><span><LocalTime /> my time</span></p>
          </div>
          <div className="card mt-8 min-h-[180px] flex-1 overflow-hidden max-lg:hidden"><DotField /></div>
        </Reveal>
        <Reveal side="right"><div className="card h-full p-6 sm:p-8"><ContactForm /></div></Reveal>
      </div>
    </section>
  )
}
