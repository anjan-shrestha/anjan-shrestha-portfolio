import type { FlowStep } from '../content'

export function FlowDiagram({ steps }: { steps: FlowStep[] }) {
  return (
    <ol>
      {steps.map((s, i) => (
        <li key={s.title}>
          <div className="rounded-xl border border-line bg-raise px-5 py-4"><p className="font-semibold text-ink">{s.title}</p><p className="text-[0.95rem]">{s.detail}</p></div>
          {i < steps.length - 1 && <svg width="14" height="34" viewBox="0 0 14 34" className="ml-7 block" aria-hidden><path d="M7 0V31M2 25.500 7 31.500 12 25.500" fill="none" stroke="var(--edge)" strokeWidth="1.700" /></svg>}
        </li>
      ))}
    </ol>
  )
}
