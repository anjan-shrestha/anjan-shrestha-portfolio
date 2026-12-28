import { useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'

type Person = { name: string; born: string; citizenship: string; mobile: string }
type Key = keyof Person
const inputs: { key: Key; label: string; type?: string }[] = [
  { key: 'name', label: 'Full name' }, { key: 'born', label: 'Date of birth', type: 'date' }, { key: 'citizenship', label: 'Citizenship number' }, { key: 'mobile', label: 'Mobile' },
]
const flip = (d: string) => d.split('-').reverse().join('/')
/** Illustrative field names. Each account form names and formats the same detail differently. */
const forms: { name: string; map: [field: string, from: Key, format?: (v: string) => string][] }[] = [
  { name: 'DEMAT', map: [['applicant_name', 'name', (v) => v.toUpperCase()], ['dob', 'born', flip], ['citizenship_no', 'citizenship'], ['mobile_no', 'mobile', (v) => v && `+977 ${v}`]] },
  { name: 'TMS', map: [['clientName', 'name'], ['birthDate', 'born'], ['idNumber', 'citizenship', (v) => v.replace(/\D/g, '')], ['phone', 'mobile']] },
  { name: 'Mero Share', map: [['fullName', 'name'], ['dateOfBirth', 'born', flip], ['citizenship', 'citizenship'], ['contact', 'mobile']] },
]

export function FormMapping() {
  const [person, setPerson] = useState<Person>({ name: 'Sita Rai', born: '1998-04-12', citizenship: '27-01-75-00123', mobile: '9800000000' })
  const [active, setActive] = useState<Key | null>(null)
  const [picked, setPicked] = useState(forms.map((f) => f.name))
  const toggle = (n: string) => { const on = picked.includes(n); play(on ? 'back' : 'next'); setPicked(on ? picked.filter((x) => x !== n) : [...picked, n]) }
  return (
    <div className="grid gap-7">
      <div className="grid gap-4 sm:grid-cols-2">
        {inputs.map((i) => (
          <label key={i.key} className="text-ink">{i.label}
            <input type={i.type ?? 'text'} value={person[i.key]} maxLength={40} autoComplete="off" onFocus={() => setActive(i.key)} onBlur={() => setActive(null)}
              onChange={(e) => setPerson({ ...person, [i.key]: e.target.value })} className="field" />
          </label>
        ))}
      </div>
      <div>
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Accounts to open">
          {forms.map((f) => <button key={f.name} type="button" className="btn !min-h-10 aria-pressed:!border-edge aria-pressed:!bg-raise" aria-pressed={picked.includes(f.name)} onClick={() => toggle(f.name)}>{picked.includes(f.name) && <span className="text-accent"><Icon name="check" size={16} /></span>}{f.name}</button>)}
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {forms.filter((f) => picked.includes(f.name)).map((f) => (
            <motion.dl key={f.name} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} aria-label={`${f.name} form`} className="min-w-0 rounded-xl border border-line bg-raise p-4">
              {f.map.map(([field, from, format]) => (
                <div key={field} className={`-mx-2 rounded-md px-2 py-1 transition-colors ${active === from ? 'bg-card' : ''}`}>
                  <dt className={`font-mono text-[0.76rem] ${active === from ? 'text-accent' : ''}`}>{field}</dt><dd className="min-h-6 break-words text-ink">{(format ?? String)(person[from])}</dd>
                </div>
              ))}
            </motion.dl>
          ))}
          {!picked.length && <p className="py-6 md:col-span-3">Choose at least one account.</p>}
        </div>
      </div>
    </div>
  )
}
