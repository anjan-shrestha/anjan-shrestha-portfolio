import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { data } from '../content'
import { chatOpen } from '../lib/actions'
import { setMoodSource, talkFor, talking } from '../lib/avatarMood'
import { localAnswer } from '../lib/localAnswers'
import { play } from '../lib/sound'
import { Icon } from './Icon'
import { MotionPrefs } from './MotionPrefs'

type Message = { role: 'user' | 'assistant'; content: string }
const { chat } = data

/** Turns web and email addresses into links. Everything else stays plain text. */
const linked = (text: string) => text.split(/(https:\/\/[^\s<>"]+[^\s<>".,;:!?)]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).map((part, i) => i % 2
  ? <a key={i} className="link" href={part.startsWith('https://') ? part : `mailto:${part}`} target={part.startsWith('https://') ? '_blank' : undefined} rel="noreferrer">{part}</a> : part)

function ChatInner() {
  const open = chatOpen.use()
  const setOpen = chatOpen.set
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [basic, setBasic] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController>(null)

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }) }, [messages, open])
  useEffect(() => { if (open) input.current?.focus({ preventScroll: true }) }, [open])
  useEffect(() => () => request.current?.abort(), [])
  // The avatar puts a hand to its chin while the chat is open.
  useEffect(() => { setMoodSource({ chat: open }); if (!open) talking(false) }, [open])
  useEffect(() => () => setMoodSource({ chat: false, talking: false }), [])
  // On phones the button steps aside while someone reads down the page.
  const [tucked, setTucked] = useState(false)
  useEffect(() => {
    let last = scrollY
    const on = () => {
      const moved = scrollY - last, end = scrollY + innerHeight > document.documentElement.scrollHeight - 120
      if (Math.abs(moved) < 8 && !end) return
      last = scrollY
      setTucked(moved > 0 && !end && scrollY > 80)
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  const close = () => { setOpen(false); launcher.current?.focus() }

  const ask = async (question: string) => {
    const q = question.trim()
    if (!q || busy) return
    play('send')
    const history: Message[] = [...messages, { role: 'user', content: q }]
    const reply = (content: string) => setMessages([...history, { role: 'assistant', content }])
    setMessages(history); setText(''); setBusy(true)
    const abort = new AbortController()
    request.current = abort
    let answer = ''
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-11) }), signal: abort.signal })
      if (res.status === 429) reply(`I've had a lot of questions just now. Try again in a few minutes, or email ${data.profile.email}.`)
      else if (!res.ok || !res.body || !res.headers.get('content-type')?.startsWith('text/plain')) throw new Error('unavailable')
      else {
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        for (;;) { const { done, value } = await reader.read(); if (done) break; answer += value; reply(answer); talking(true) }
        talkFor('')
        if (!answer) throw new Error('empty')
        setBasic(false)
      }
    } catch {
      if (abort.signal.aborted) return
      if (answer) reply(`${answer}\n\nThe connection dropped here. Ask again to get the rest.`)
      else { const local = localAnswer(data, q); setBasic(true); reply(local); talkFor(local) }
    }
    play('receive')
    setBusy(false)
  }
  const clear = () => { request.current?.abort(); talking(false); setMessages([]); setBusy(false); setText(''); play('close'); input.current?.focus() }
  const submit = (e: FormEvent) => { e.preventDefault(); void ask(text) }

  return (
    <div className="no-print">
      <AnimatePresence>
        {open && (
          <motion.section role="dialog" aria-label={chat.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.18 }}
            onKeyDown={(e) => e.key === 'Escape' && close()}
            className="card glow-border glass fixed right-4 bottom-20 z-40 flex h-[min(560px,calc(100dvh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5"><h2 className="flex items-center gap-2 text-[1.05rem]"><span className="live-dot" />{chat.title}</h2><span className="flex">{messages.length > 0 && <button type="button" className="icon-btn !w-auto px-2.5 text-[0.85rem]" onClick={clear}>Clear</button>}<button type="button" className="icon-btn" aria-label="Close chat" onClick={close}><Icon name="close" /></button></span></div>
            <div ref={log} role="log" aria-live="polite" aria-busy={busy} tabIndex={0} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
              <p className="mr-8 rounded-xl bg-raise px-4 py-2.5 text-ink">{chat.greeting}</p>
              {messages.map((m, i) => (
                <motion.p key={i} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.22 }} className={`rounded-xl px-4 py-2.5 break-words whitespace-pre-wrap ${m.role === 'user' ? 'ml-8 self-end bg-badge text-on-badge' : 'mr-8 self-start bg-raise text-ink'}`}><span className="sr-only">{m.role === 'user' ? 'You: ' : 'Assistant: '}</span>{m.role === 'user' ? m.content : linked(m.content)}</motion.p>
              ))}
              {busy && messages.at(-1)?.role === 'user' && <p className="typing mr-8 self-start rounded-xl bg-raise px-4 py-3.5" role="status"><span className="sr-only">Thinking</span><i /><i /><i /></p>}
              {!messages.length && <div className="mt-auto grid justify-items-start gap-2">{chat.suggestions.map((s) => <button key={s} type="button" className="rounded-xl border border-line px-4 py-2 text-left text-ink hover:border-edge" onClick={() => void ask(s)}>{s}</button>)}</div>}
            </div>
            <form onSubmit={submit} className="border-t border-line p-3">
              <div className="flex items-end gap-2">
                <textarea ref={input} rows={1} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder="Type a question"
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text) } }}
                  className="field-sizing-content max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-lg border border-line bg-page px-3 py-2.5 text-ink placeholder:text-body" />
                <button className="btn btn-fill" disabled={busy || !text.trim()}>Send</button>
              </div>
              <p className="mt-2 px-1 text-[0.82rem]">{basic ? 'The AI is offline, so these are basic answers from this site.' : "AI answers can be wrong. Please don't share private details."}</p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <button ref={launcher} type="button" aria-expanded={open} aria-label={open ? 'Close chat' : chat.title} onClick={() => { play(open ? 'close' : 'open'); setOpen(!open) }}
        className={`btn btn-fill fixed right-4 bottom-4 z-40 !min-h-12 shadow-lg !transition-[translate,opacity,background-color] duration-200 ${tucked && !open ? 'max-sm:translate-y-20 max-sm:opacity-0 max-sm:focus-visible:translate-y-0 max-sm:focus-visible:opacity-100' : ''}`}><Icon name={open ? 'close' : 'chat'} /><span className="max-sm:sr-only">{open ? 'Close' : 'Ask AI'}</span></button>
    </div>
  )
}

/** Wrapped so its animations respect visitors who reduce motion. */
export function Chat() {
  return <MotionPrefs><ChatInner /></MotionPrefs>
}
