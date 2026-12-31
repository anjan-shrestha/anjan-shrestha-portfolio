import { education, experience, facts, moreWork, projects, site, stack } from '../content'
import { copyEmail } from '../lib/actions'
import { ContactForm } from './Contact'

const H2 = ({ children }: { children: string }) => <h2 className="mt-12 mb-4 text-[1.45rem] font-semibold tracking-tight print:mt-6 print:mb-2">{children}</h2>

export function RecruiterView() {
  const rows = [
    ...projects.map((p) => ({ name: p.name, text: p.summary, role: p.role, stack: p.stack.join(', '), live: p.live, page: `/projects/${p.id}` })),
    ...moreWork.map((m) => ({ name: m.name, text: m.text, role: '', stack: '', live: m.live, page: '' })),
  ]
  return (
    <div className="wrap max-w-[980px] pt-28 pb-20 print:pt-0 print:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="text-[2.4rem] leading-tight font-semibold tracking-[-0.035em]">{site.name}</h1>
          <p className="text-[1.15rem] text-ink">{site.role}: React, Next.js, TypeScript</p>
          <p className="mt-1">{site.location}. <span>{site.status}.</span></p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={() => window.print()}>Print</button>
          <a className="btn btn-fill" href={site.cv} download>Download resume</a>
        </div>
      </div>
      <dl className="mt-8 grid grid-cols-2 border-y border-line md:grid-cols-4 print:mt-4 print:grid-cols-4">
        {facts.map((f) => <div key={f.label} className="flex flex-col-reverse justify-end py-5 pr-4 print:py-2"><dt className="text-[0.95rem]">{f.label}</dt><dd className="text-[1.9rem] leading-tight font-semibold tracking-tight text-ink">{f.value}</dd></div>)}
      </dl>
      <section id="projects" tabIndex={-1}>
        <H2>Projects</H2>
        <table className="w-full text-left align-top text-[0.96rem]">
          <thead className="max-md:sr-only"><tr className="border-b border-line text-ink">{['Project', 'What it does', 'My part', 'Stack'].map((h) => <th key={h} scope="col" className="py-2 pr-5 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="keep border-b border-line max-md:block max-md:py-4 md:[&>*]:py-3 md:[&>*]:pr-5 md:[&>*]:align-top max-md:[&>*]:block">
                <th scope="row" className="font-semibold text-ink md:w-[24%]">{r.page ? <a className="hover:text-accent" href={r.page}>{r.name}</a> : r.name}{r.live && <a className="link block w-fit font-normal" href={r.live} target="_blank" rel="noreferrer">Live site</a>}</th>
                <td className="md:w-[32%]">{r.text}</td><td className="md:w-[22%]">{r.role}</td><td>{r.stack}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section id="experience" tabIndex={-1}>
        <H2>Experience</H2>
        <div className="grid gap-7 print:gap-3">
          {experience.map((e) => (
            <div key={e.role} className="keep">
              <div className="flex flex-wrap justify-between gap-x-6"><h3 className="text-[1.08rem] font-semibold">{e.role}, {e.company}</h3><p>{e.dates}</p></div>
              <ul className="mt-2 grid list-disc gap-1 pl-5">{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>
      <H2>Stack</H2>
      <dl className="grid gap-2">{stack.map((g) => <div key={g.group} className="sm:flex print:flex"><dt className="w-52 shrink-0 text-ink">{g.group}</dt><dd>{g.items.join(', ')}</dd></div>)}</dl>
      <H2>Education and training</H2>
      <ul className="grid gap-1.5">{education.map((e) => <li key={e.name}><span className="text-ink">{e.name}</span>, {e.place}, {e.dates}</li>)}</ul>
      <section id="contact" tabIndex={-1} className="keep">
        <H2>Contact</H2>
        <p><a className="link" href={`mailto:${site.email}`}>{site.email}</a></p>
        <p className="mt-1"><a className="link" href={site.github} target="_blank" rel="noreferrer">GitHub</a></p>
        <button type="button" className="btn no-print mt-5" onClick={() => void copyEmail()}>Copy email</button>
        <div className="card no-print mt-8 p-6 sm:p-8"><ContactForm /></div>
      </section>
    </div>
  )
}
