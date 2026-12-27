import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { tick } from '../../lib/sound'
import { Icon } from '../Icon'

const steps = ['Details', 'Document', 'Video check', 'Review', 'Approved']

export function KycFlow() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [id, setId] = useState('')
  const [doc, setDoc] = useState('')
  const [errors, setErrors] = useState<{ name?: string; id?: string; doc?: string }>({})
  const [note, setNote] = useState('')
  const go = (n: number) => { tick(480 + n * 60); setStep(n) }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = {
      name: name.trim().length < 2 ? 'Enter a name with at least 2 letters' : undefined,
      id: /^\d{6}$/.test(id) ? undefined : 'Enter exactly 6 digits',
    }
    setErrors(found)
    if (!found.name && !found.id) { setNote(''); go(doc ? 3 : 1) }
  }
  const field = (key: 'name' | 'id', label: string, value: string, set: (v: string) => void) => (
    <label className="block text-ink">{label}
      <input value={value} onChange={(e) => { set(e.target.value); setErrors((x) => ({ ...x, [key]: undefined })) }} inputMode={key === 'id' ? 'numeric' : undefined} autoComplete="off"
        aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `err-${key}` : undefined}
        className="mt-1.5 block h-11 w-full rounded-lg border bg-page px-3 text-ink" style={{ borderColor: errors[key] ? 'var(--bad)' : 'var(--line)' }} />
      {errors[key] && <span id={`err-${key}`} className="mt-1 block text-[0.92rem] text-bad">{errors[key]}</span>}
    </label>
  )
  return (
    <div className="flex h-full min-h-[560px] flex-col p-6 sm:p-8">
      <h3 className="text-[1.35rem] font-semibold tracking-tight">Open an account</h3>
      <p className="mt-1">A tiny KYC flow. Invent the details, then try sending it back from review.</p>
      <ol className="my-7 grid grid-cols-5 gap-1.5" aria-label="Progress">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className={`text-[0.8rem] ${i === step ? 'text-ink' : ''}`}>
            <span className="mb-2 block h-1 overflow-hidden rounded-full bg-raise"><motion.span className="bar block h-full bg-accent" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.3 }} /></span>
            <span className={i === step ? '' : 'max-sm:sr-only'}>{s}</span>
          </li>
        ))}
      </ol>
      <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="flex flex-1 flex-col" aria-live="polite">
        {step === 0 && (
          <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-5">
            {note && <p className="rounded-lg border border-line bg-raise px-4 py-3 text-ink">{note}</p>}
            {field('name', 'Full name', name, setName)}
            {field('id', 'Made-up ID, 6 digits', id, setId)}
            <button className="btn btn-fill mt-auto self-start">Continue</button>
          </form>
        )}
        {step === 1 && (
          <>
            <fieldset className="grid gap-3"><legend className="mb-3 text-ink">Attach a sample document</legend>
              {['Citizenship certificate', 'Passport', 'Driving licence'].map((d) => (
                <label key={d} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-line px-4 text-ink has-checked:border-edge has-checked:bg-raise">
                  <input type="radio" name="doc" checked={doc === d} onChange={() => { setDoc(d); setErrors({}) }} className="accent-[var(--accent)]" />{d}
                </label>
              ))}
            </fieldset>
            {errors.doc && <p className="mt-3 text-bad">{errors.doc}</p>}
            <button type="button" className="btn btn-fill mt-auto self-start" onClick={() => (doc ? go(2) : setErrors({ doc: 'Choose a document to continue' }))}>Attach and continue</button>
          </>
        )}
        {step === 2 && (
          <>
            <div className="grid flex-1 place-items-center rounded-xl border border-line bg-raise p-6 text-center">
              <div><span className="mx-auto mb-4 grid size-20 place-items-center rounded-full border border-edge text-[1.6rem] font-semibold text-ink">{name.trim()[0]?.toUpperCase()}</span><p className="text-ink">Simulated call with a bank officer</p><p>Your camera is not used.</p></div>
            </div>
            <button type="button" className="btn btn-fill mt-6 self-start" onClick={() => go(3)}>Confirm identity</button>
          </>
        )}
        {step === 3 && (
          <>
            <p className="mb-4 text-ink">You are the bank officer now. Check the record.</p>
            <dl className="grid gap-3 rounded-xl border border-line bg-raise p-5">
              {[['Name', name], ['ID', id], ['Document', doc], ['Video check', 'Completed']].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt>{k}</dt><dd className="min-w-0 text-right break-words text-ink">{v}</dd></div>)}
            </dl>
            <div className="mt-auto flex flex-wrap gap-3 pt-6">
              <button type="button" className="btn btn-fill" onClick={() => go(4)}>Approve</button>
              <button type="button" className="btn" onClick={() => { setNote('Sent back for correction. Your answers and document are still here.'); go(0) }}>Send back</button>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <div className="grid flex-1 place-items-center text-center"><div>
              <span className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-fill text-on-fill"><Icon name="check" size={30} /></span>
              <p className="text-[1.25rem] font-semibold text-ink">Account approved</p><p>Welcome aboard, {name.trim()}.</p>
            </div></div>
            <button type="button" className="btn mt-6 self-start" onClick={() => { setName(''); setId(''); setDoc(''); setNote(''); go(0) }}>Start over</button>
          </>
        )}
      </motion.div>
    </div>
  )
}
