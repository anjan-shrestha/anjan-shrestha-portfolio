import { experience, site, stack } from '../../content'

export type Faq = { q: string; a: string }

/** Answers come from the site's own content, so they stay true when it is edited. */
export function buildFaq(timeZone = 'Asia/Kathmandu'): Faq[] {
  const tools = stack.flatMap((g) => g.items).slice(0, 8).join(', ')
  const now = experience[0]
  return [
    { q: 'What do you build?', a: `Frontends for banks and brokers: account opening, video KYC, approval workflows and portfolio screens. ${site.tagline}` },
    { q: 'Which tools do you work with?', a: `${tools} and more. I also have backend experience with Node.js, Express and databases, so I can follow an API from the screen to the server.` },
    { q: 'Are you open to new roles?', a: `${site.status}. ${now ? `Right now I am a ${now.role} at ${now.company}.` : ''}`.trim() },
    { q: 'How do you work with a team?', a: 'I agree API contracts and validation with backend and QA, review code, and help other developers when they get stuck on frontend or integration problems.' },
    { q: 'Where are you, and when can we talk?', a: `I am in ${site.location} (${timeZone.replace('_', ' ')}). Email is the quickest way to reach me, at ${site.email}.` },
    { q: 'Can I see your CV?', a: 'Yes. Use the Resume button at the bottom of this page, or ask the AI assistant about my experience.' },
  ]
}

/** Moves a slider index by one step in either direction, wrapping at both ends. */
export const step = (i: number, by: number, n: number) => (n ? (((i + by) % n) + n) % n : 0)
