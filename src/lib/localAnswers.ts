import type { Site } from '../schema'

const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`)
const has = (q: string, ...words: string[]) => words.some((w) => new RegExp(`(^|[^a-z])${w}`, 'i').test(q))

const whole = (q: string, word: string) => new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`, 'i').test(q)
const common = new Set('about anjan does have has with what when where which that this from your will would could can know there their been into much many more some them they the and for are was you did done any all how who why tell show work worked working project projects process system service management design'.split(' '))

/** Whole words only, so "GitHub" is not Git and "invite" is not Vite. */
function knows(q: string, skill: string) {
  const name = skill.toLowerCase().replace(/ to .*/, '')
  const js = name.endsWith('.js'), bare = name.replace(/\.js$/, '').replace(/\d+$/, '')
  if (whole(q, name) || (js && (whole(q, `${bare}js`) || whole(q, `${bare} js`)))) return true
  return whole(q, bare) && (!js || has(q, 'know', 'use', 'with', 'skill', 'experience', 'familiar'))
}

/** Simple answers from the site's own content, used when the AI service is not available. */
export function localAnswer(s: Site, question: string): string {
  const q = question.toLowerCase()
  const { name, email, location, status, bio, role, github, linkedin } = s.profile
  const first = name.split(' ')[0]
  if (/^\s*(hi|hello|hey|namaste)\b[\s!.]*$/.test(q)) return `Hello! Ask me about ${first}'s projects, skills or experience.`
  if (has(q, 'resume', 'cv([^a-z]|$)')) return `You can download ${first}'s resume with the Resume button at the top of the page.`
  if (has(q, 'linkedin')) return linkedin ? `${first}'s LinkedIn is ${linkedin}.` : `There is no LinkedIn link on this site yet. The best way to reach ${first} is ${email}.`
  if (has(q, 'github', 'source code', 'repo')) return `${first}'s GitHub is ${github}. Client project code is private.`
  if (has(q, 'salary', 'rate([^a-z]|$)', 'notice', 'visa', 'relocat')) return `I don't have that information. Please ask ${first} at ${email}.`
  if (has(q, 'contact', 'email', 'touch', 'reach', 'hire', 'phone', 'interview')) return `The best way to reach ${first} is ${email}, or the contact form at the bottom of the page.`
  const vague = ['system', 'process', 'service', 'management']
  const project = s.projects.find((p) => p.name && q.includes(p.name.toLowerCase())) ?? s.projects.find((p) => p.name.toLowerCase().split(' ').some((w) => w.length > 5 && !vague.includes(w) && whole(q, w)))
  if (project) return `${project.name}: ${project.summary} ${first}'s part: ${project.role}. Stack: ${list(project.stack)}.`
  const skill = s.stack.flatMap((g) => g.items).filter((i) => knows(q, i))
  if (skill.length) return `Yes, ${list(skill)} ${skill.length > 1 ? 'are' : 'is'} in ${first}'s stack.`
  const group = s.stack.find((g) => g.items.length && whole(q.replace(/(back|front)[ -]end/g, '$1end'), g.group.toLowerCase().split(' ')[0]))
  if (group) return `${group.group}: ${list(group.items)}.`
  if (has(q, 'who is', 'who\'s', 'about anjan$', 'introduce', 'summary') || new RegExp(`about ${first}[?.! ]*$`, 'i').test(q)) return `${name} is a ${role} in ${location}. ${bio}`
  if (has(q, 'available', 'open to', 'looking')) return `${status}. For details, email ${email}.`
  if (has(q, 'skill', 'stack', 'tech', 'language', 'framework', 'tool')) return s.stack.map((g) => `${g.group}: ${g.items.join(', ')}`).join('. ') + '.'
  if (has(q, 'project', 'built', 'build', 'work on', 'portfolio')) return `${first}'s main projects are ${list(s.projects.map((p) => p.name))}. Ask about any of them.`
  if (has(q, 'study', 'studied', 'education', 'degree', 'college')) return s.education.map((e) => `${e.name}, ${e.place}, ${e.dates}`).join('. ') + '.'
  // Looks for the topic in the work history before giving up.
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !common.has(w) && w !== first.toLowerCase())
  const best = [...s.experience.flatMap((e) => e.points.map((p) => ({ text: p, at: e.company }))), ...s.moreWork.map((m) => ({ text: m.text, at: m.name }))]
    .map((l) => ({ ...l, score: words.filter((w) => whole(l.text, w)).length })).sort((a, b) => b.score - a.score)[0]
  if (best?.score && !has(q, 'experience', 'where', 'years')) return `From ${best.at}: ${best.text}`
  const asked = question.match(/\b(?:know|use|used|familiar with|experience with|experience in|worked with)\s+([A-Z][\w.+#-]*\w|[A-Z])/)?.[1]
  if (asked) return `${asked} isn't listed in ${first}'s stack. You can ask ${first} directly at ${email}.`
  if (has(q, 'where', 'location', 'live', 'based') && !has(q, 'work')) return `${first} is based in ${location}.`
  if (has(q, 'experience', 'job', 'work', 'company', 'career')) return s.experience.map((e) => `${e.role} at ${e.company}, ${e.dates}`).join('. ') + '.'
  return `I can answer questions about ${first}'s projects, skills, experience and contact details. For anything else, email ${email}.`
}
