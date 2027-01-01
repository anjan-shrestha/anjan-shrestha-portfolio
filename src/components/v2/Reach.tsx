import { contact, headings, site } from '../../content'
import { copyEmail } from '../../lib/actions'
import { useZoneTime } from '../../lib/clock'
import { play } from '../../lib/sound'
import { ContactForm, channels } from '../Contact'
import { Icon } from '../Icon'
import { Item, Magnetic, Rise, Stagger } from './motion'

/**
 * Contact, v2 style: a centred invitation with the email set large, the places to find me as pills, the local time,
 * and the form below in one wide card.
 */
export function Reach() {
  const now = useZoneTime(contact.timeZone)
  return (
    <section id="contact" className="v2-wrap scroll-mt-24 py-20 text-center lg:py-28" aria-labelledby="v2-contact">
      <Stagger className="mx-auto max-w-3xl">
        <Item><p className="v2-label justify-center">Contact</p></Item>
        <Item><h2 id="v2-contact" className="mt-5 text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.02]">{headings.contact}</h2></Item>
        <Item><p className="mx-auto mt-5 max-w-xl text-[1.1rem]">{contact.intro}</p></Item>
        <Item>
          <div className="mt-9 flex flex-col items-center gap-3">
            <Magnetic strength={0.18}>
              <a href={`mailto:${site.email}`} className="v2-mail" onClick={() => play('select')}>{site.email}</a>
            </Magnetic>
            <button type="button" className="v2-link text-[0.92rem]" onClick={() => void copyEmail()} aria-label={`Copy email address ${site.email}`}><Icon name="copy" size={15} />Copy address</button>
          </div>
        </Item>
        <Item>
          <ul className="mt-9 flex flex-wrap justify-center gap-2" aria-label="Find me elsewhere">
            {channels().map((c) => (
              <li key={c.label}><a href={c.href} {...(c.download ? { download: true } : { target: '_blank', rel: 'noreferrer' })} onClick={() => play('tap')} className="v2-pill"><Icon name={c.icon} size={16} />{c.label}</a></li>
            ))}
          </ul>
        </Item>
        <Item><p className="mt-6 text-[0.92rem]" suppressHydrationWarning>{site.location}{now && ` · ${now.time} (${now.offset}) · ${now.awake ? 'I usually reply the same day' : 'I will reply in the morning'}`}</p></Item>
      </Stagger>
      <Rise className="mx-auto mt-14 max-w-3xl text-left">
        <div className="v2-card p-6 sm:p-9 hover:!translate-y-0">
          <h3 className="text-[1.35rem] text-ink">Or send a message here</h3>
          <p className="mt-1 mb-7 text-[0.95rem]">It comes straight to my inbox.</p>
          <ContactForm />
        </div>
      </Rise>
    </section>
  )
}
