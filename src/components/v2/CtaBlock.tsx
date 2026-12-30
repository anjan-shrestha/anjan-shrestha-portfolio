import { site } from '../../content'
import { Icon } from '../Icon'

/** The big dark block. The orb is plain CSS, a soft stand-in for a 3D accent. */
export function CtaBlock() {
  return (
    <section className="mx-auto w-[min(1120px,100%-2rem)] py-10" aria-labelledby="v2-cta">
      <div className="relative overflow-hidden rounded-[2.2rem] bg-[#0b0b0b] px-6 py-16 text-center sm:px-16">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-[#b5c7cf]/20 blur-3xl" aria-hidden />
        <h2 id="v2-cta" className="relative mx-auto max-w-xl text-[clamp(1.9rem,4.4vw,3rem)] leading-tight !text-white">Clear forms, calm banking.</h2>
        <div className="v2-orb relative mx-auto my-10 size-28 rounded-full sm:size-36" aria-hidden />
        <p className="relative mx-auto max-w-lg text-[1.05rem] text-white/80">If you need a developer who can turn long, strict banking workflows into screens people finish, and who keeps working with the backend and QA until it ships, I would like to work with you.</p>
        <a href={`mailto:${site.email}`} className="relative mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 font-medium text-[#0b0b0b]">Let&apos;s work together <Icon name="arrow" size={16} /></a>
      </div>
    </section>
  )
}
