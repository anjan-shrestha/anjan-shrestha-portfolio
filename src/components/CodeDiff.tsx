import type { Project } from '../content'

export function CodeDiff({ title, before, after, why }: Project['tradeoff']) {
  return (
    <div>
      <h3 className="text-[1.25rem] font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 mb-5">{why}</p>
      {([['Before', before], ['After', after]] as const).filter(([, code]) => code).map(([label, code]) => (
        <figure key={label} className="mb-4 overflow-hidden rounded-xl border border-line bg-raise">
          <figcaption className="flex items-center gap-2 border-b border-line px-4 py-2 text-[0.9rem] text-ink">
            <span aria-hidden className="font-mono" style={{ color: label === 'After' ? 'var(--accent)' : 'var(--bad)' }}>{label === 'After' ? '+' : '−'}</span>{label}
          </figcaption>
          <pre className="code text-ink" tabIndex={0} aria-label={`${label} code`}><code>{code}</code></pre>
        </figure>
      ))}
      {(before || after) && <p className="text-[0.92rem]">Illustrative example written for this site. It is not client code.</p>}
    </div>
  )
}
