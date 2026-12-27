import type { Site } from '../schema'

const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`)
const has = (q: string, ...words: string[]) => words.some((w) => new RegExp(`(^|[^a-z])${w}`, 'i').test(q))

/** Simple answers from the site's own content, used when the AI service is not available. */
export function localAnswer(s: Site, question: string): string {
  const q = question.toLowerCase()
  const { name, email, location, status } = s.profile
  const first = name.split(' ')[0]
  const project = s.projects.find((p) => p.name && q.includes(p.name.toLowerCase())) ?? s.projects.find((p) => p.name.toLowerCase().split(' ').some((w) => w.length > 5 && q.includes(w)))
  if (project) return `${project.name}: ${project.summary} ${first}'s part: ${project.role}. Stack: ${list(project.stack)}.`
  const skill = s.stack.flatMap((g) => g.items).filter((i) => q.includes(i.toLowerCase().replace(/\.js$/, '')))
  if (skill.length) return `Yes, ${list(skill)} ${skill.length > 1 ? 'are' : 'is'} in ${first}'s stack.`
  if (has(q, 'contact', 'email', 'touch', 'reach', 'hire', 'phone')) return `The best way to reach ${first} is ${email}.`
  if (has(q, 'available', 'open to', 'looking', 'notice')) return `${status}. For details, email ${email}.`
  if (has(q, 'skill', 'stack', 'tech', 'language', 'framework', 'tool')) return s.stack.map((g) => `${g.group}: ${g.items.join(', ')}`).join('. ') + '.'
  if (has(q, 'project', 'built', 'build', 'work on', 'portfolio')) return `${first}'s main projects are ${list(s.projects.map((p) => p.name))}. Ask about any of them.`
  if (has(q, 'experience', 'job', 'work', 'company', 'career')) return s.experience.map((e) => `${e.role} at ${e.company}, ${e.dates}`).join('. ') + '.'
  if (has(q, 'study', 'studied', 'education', 'degree', 'college')) return s.education.map((e) => `${e.name}, ${e.place}, ${e.dates}`).join('. ') + '.'
  if (has(q, 'where', 'location', 'live', 'based')) return `${first} is based in ${location}.`
  return `I can answer questions about ${first}'s projects, skills, experience and contact details. For anything else, email ${email}.`
}
