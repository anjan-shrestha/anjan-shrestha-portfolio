# Project log

What this site is, how it fits together, and why it was built this way. Add a dated entry under **Changes** whenever something meaningful changes.

## Where things are

| To change | Go to |
|---|---|
| Text, projects, skills, pages, colors, fonts, effects | `/admin`, which edits `content/site.json` |
| Page sections | `src/components/` |
| What the editor can edit | `src/admin/fields.ts` (forms) and `src/schema.ts` (types and checks) |
| How design settings become CSS | `src/lib/design.ts` |
| Chat assistant | `api/chat.ts` (server), `src/components/Chat.tsx` (panel), `src/lib/localAnswers.ts` (answers without AI) |
| Contact form | `src/components/Contact.tsx` (form), `api/contact.ts` (sends the email), `api/_shared.ts` (checks used by both) |
| Sounds | `src/lib/sound.ts` |
| Skill logos | `scripts/build-logos.mjs`, then `npm run logos` |
| Scroll effects | `src/components/Reveal.tsx`, `src/components/Story.tsx` |
| 3D avatar | `scripts/avatar.config.mjs` (features), `scripts/build-avatar.mjs` (shapes), `src/components/AvatarScene.tsx` (movement and moods) |
| Build, page files, local saving | `vite-cms.ts` |

## Features
- **Themes**: Dark, Light and Ultra, with a Display menu for theme and motion, and a mute button always in view on desktop
- **Hero**: 3D avatar that follows the cursor, with moods: focused while a breakdown is open, grin in the Lab, wave when the email is copied
- **Scroll story**: explains the Core Banking eService by following one application from form to approval, with the tools used at each stage
- **Projects**: filters and an engineering breakdown with overview, system flow and trade-off
- **Lab**: five working demos, each linked to a real project and its breakdown
- **Contact form**: name, email, company, reason and message, sent to the email in the profile
- **Sounds**: off until a visitor turns them on. A different sound for each kind of action, in three styles
- **Recruiter view**: compact, printable, no 3D. Share it with `/?view=recruiter`
- **Command palette**: Ctrl or Cmd + K. Secret words: `lime`, `roast`, `stack`. The Konami code works too
- **Last shipped card**: deploy and test results, with a fallback if GitHub is unavailable
- **CMS**: draft, live preview, undo, checks before publishing, accent presets, duplicate, case study template, backup and restore, Ctrl or Cmd + S, and a preview switch on phones
- **Chat assistant**: answers from the site's own content

## Decisions
- **Content is one JSON file in Git.** No database to pay for or back up, and every publish can be undone from Git history.
- **The CMS has no password.** Anyone can open `/admin`, but publishing needs a GitHub token with write access to this repository. The token stays in the browser tab and goes only to GitHub.
- **Drafts live in the browser** that made them until they are published.
- **Every page is a real HTML file**, so links, titles and search work without server rules.
- **The chat key stays on the server.** Limits: 500 characters a question, 15 questions per 10 minutes per visitor (approximate), short answers. The firm limit is the spend limit on the API account.
- **3D loads after the text**, and never in Recruiter view.
- **Client work is described only as far as the resume supports.** Code samples and private interfaces are labeled illustrative. No invented metrics.
- **Bank login page screenshot is not used**, because a picture of a bank login on another domain can look like phishing.
- **The resume says "4+ years"; the site says "since 2023"**, matching the listed roles.
- **The avatar was modeled from a photo.** The photo is not stored in this project.

## Changes
### 2026-12-29
- Moved from Vite to Next.js (App Router). Pages are server-rendered, so search engines read real HTML. Every route has its own metadata (`src/seo.ts`), plus JSON-LD, sitemap, robots and manifest
- `/admin` is now a Next route. Local saving works in `npm run dev` only (`src/server/cms.ts`); the deployed editor publishes through GitHub as before
- `api/` moved to `src/server/` and is exposed through `app/api/*/route.ts`
- New purple/blue/cyan palette, hero with typing text, floating keywords and a handshake, thinking and talking avatar
- New Playground with four games, a project showcase with gallery and screenshots from `public/projects/`, and a chat with typing indicator and clear button
- Old tools that assumed Vite (`npm run measure`, the bundle card numbers) are not updated yet
### 2026-12-28
- Official logos for skills, project stacks and the scrolling words (from Simple Icons). Zustand, Yup and CI/CD have none there and use plain icons
- Avatar: beard fades into the cheeks and sideburns; nose rebuilt as one surface with a bridge, rounded tip and wings
- Contact form that emails messages through Resend. If sending fails, the text is kept and can be opened in the visitor's email app
- Sections slide and fade in; the scroll story enters from both sides and drifts away. Switch: Effects in the CMS
- Scroll story now says which project it explains. Lab demos rebuilt around the four featured projects
- New sounds with three styles and a volume setting
- New footer with sections, projects, links and local time. The dot field moved from the Lab to the contact section
- Hero shortened to name, role with location, and one sentence. The label on the avatar is gone. The scrolling row shows large logos only
- Ctrl K and Recruiter view buttons hidden from the menu bar; switches are in the CMS under Effects. The shortcut and `/?view=recruiter` still work
- Menu bar is narrower and centered. Name, headline and description share one typeface and animate in; the name waves under the pointer
- Fixed: smooth jumps past the scroll story (menu links, back to top) could stop halfway
- CMS: new Lab and Contact sections, story intro and tools, sound and scroll settings. Older drafts and backups still open
### 2026-12-27
- First version: all sections, three themes, Recruiter view, palette, Lab, tests
- Avatar modeled on Anjan: swept black hair, full beard, straight brows
- Added the CMS and extra pages; moved all content and design settings to `content/site.json`
- Added the chat assistant
- Added the scroll story and moved theme, sound and motion into one Display menu
- Tested every requested feature and fixed what turned up:
  - Avatar: tapered moustache and brows, beard joins at the mouth, model compressed from 2 MB to under 700 KB, still picture shown while it loads
  - Mute button back in the menu bar; ticker pause button no longer sits under the chat button; chat button steps aside on phones while reading
  - Chat: works with models that have no fallback (Claude Haiku 5.5), links are clickable, better answers when the AI is offline
  - CMS: accent presets, reset colors, duplicate, case study template, restore backup, keyboard save, preview follows the section being edited
