import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'

type Field = { name: string; label: string; rule?: 'phone' | 'number'; minor?: boolean }
const shared: Field[] = [{ name: 'fullName', label: 'Full name' }, { name: 'mobile', label: 'Mobile, 10 digits', rule: 'phone' }, { name: 'guardian', label: 'Guardian name', minor: true }]
const requests: Record<string, Field[]> = {
  'New account': [...shared, { name: 'branch', label: 'Branch' }],
  'Cheque book': [shared[0], { name: 'account', label: 'Account number', rule: 'number' }, { name: 'leaves', label: 'Number of cheques', rule: 'number' }],
  'Card request': [...shared, { name: 'account', label: 'Account number', rule: 'number' }],
}
const check = (f: Field, v: string) => (!v.trim() ? 'This field is required' : f.rule === 'phone' && !/^\d{10}$/.test(v) ? 'Enter 10 digits' : f.rule === 'number' && !/^\d+$/.test(v) ? 'Use numbers only' : '')

export function FormBuilder() {
  const [request, setRequest] = useState('New account')
  const [minor, setMinor] = useState(false)
  const [values, setValues] = useState<Record<string, string>>({})
  const [checked, setChecked] = useState(false)
  const fields = requests[request].filter((f) => !f.minor || minor)
  const wrong = fields.filter((f) => check(f, values[f.name] ?? ''))
  const submit = (e: FormEvent) => { e.preventDefault(); setChecked(true); play(wrong.length ? 'error' : 'success') }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="seg flex-wrap" role="group" aria-label="Bank request">{Object.keys(requests).map((r) => <button key={r} type="button" aria-pressed={r === request} onClick={() => { play('select'); setRequest(r); setChecked(false) }}>{r}</button>)}</div>
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-ink"><input type="checkbox" checked={minor} onChange={(e) => { play(e.target.checked ? 'next' : 'back'); setMinor(e.target.checked); setChecked(false) }} className="size-4.5 accent-[var(--accent)]" />Applicant is under 18</label>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="min-w-0"><p className="mb-2 text-ink">The list</p>
          <div className="code rounded-xl border border-line bg-raise text-ink" role="img" aria-label={`${fields.length} fields listed`}>
            <AnimatePresence initial={false} mode="popLayout">{fields.map((f) => <motion.div key={f.name} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>{'{ '}name: <span className="text-accent">'{f.name}'</span>{f.rule && <>, rule: '{f.rule}'</>}{' },'}</motion.div>)}</AnimatePresence>
          </div>
        </div>
        <form onSubmit={submit} noValidate><p className="mb-2 text-ink">The form it makes</p>
          <div className="grid gap-4">
            <AnimatePresence initial={false} mode="popLayout">
              {fields.map((f) => { const bad = checked ? check(f, values[f.name] ?? '') : ''; return (
                <motion.label key={f.name} layout initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} className="block text-ink">{f.label}
                  <input value={values[f.name] ?? ''} maxLength={40} inputMode={f.rule ? 'numeric' : undefined} autoComplete="off" onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} aria-invalid={!!bad} aria-describedby={bad ? `b-${f.name}` : undefined} className="field" />
                  {bad && <span id={`b-${f.name}`} className="mt-1 block text-[0.92rem] text-bad">{bad}</span>}
                </motion.label>) })}
            </AnimatePresence>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4"><button className="btn">Check the form</button><p role="status" className="flex items-center gap-2 text-accent">{checked && !wrong.length && <><Icon name="check" />Every field passes</>}</p></div>
        </form>
      </div>
    </div>
  )
}
