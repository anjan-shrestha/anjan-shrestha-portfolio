# Anjan Shrestha portfolio

Next.js (App Router), React, TypeScript, Tailwind CSS, Motion and React Three Fiber. See [PROJECT_LOG.md](PROJECT_LOG.md) for how it works and why.

```sh
npm install
npm run dev     # site at http://localhost:3000, editor at http://localhost:3000/admin
npm test
npm run lint
npm run build
```

## Editing the site
**On this PC:** run `npm run dev`, open `/admin/`, make changes and press **Save**. Then commit and push.

**From anywhere:** open `/admin/` on the live site.
1. On GitHub, create a fine-grained access token for this repository only, with **Contents: Read and write**.
2. In the editor, open **Publishing** and connect with the token.
3. Edit, check the preview, and press **Publish**. The site redeploys by itself.

## Search engine optimisation (SEO)
Every route sets its own metadata in code (`src/seo.ts`, used by `app/layout.tsx`, `app/page.tsx`, `app/[slug]/page.tsx`, `app/not-found.tsx`, `app/admin/page.tsx`): title, description, keywords, canonical address, Open Graph and Twitter cards, and robots rules. The text comes from **Search and sharing** in /admin. The homepage also carries JSON-LD (Person, WebSite, ProfilePage) that ties the name "Anjan Shrestha" to the site, GitHub and LinkedIn. `/sitemap.xml`, `/robots.txt` and a web manifest are generated.

Nobody can promise first place on Google. These steps do the most:
1. Deploy at the address in **Website address** (default https://www.anjanshrestha1.com.np) and redirect the other version to it.
2. Add the site in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), submit `/sitemap.xml`, and set `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` in the host's environment settings.
3. Add your LinkedIn address in /admin, and use the exact name "Anjan Shrestha" on GitHub, LinkedIn, dev.to and any talks, linking each to the site. Links from those profiles are the strongest signal for a name search.
4. Add real project screenshots and write case studies as extra pages. Fresh, specific content ranks; thin pages do not.

## Chat assistant
Set `ANTHROPIC_API_KEY` in the Vercel project settings. Create the key in the [Claude Console](https://platform.claude.com/) and set a monthly spend limit there. Without a key, the chat gives basic answers from the site's content.

The default model is Claude Opus 5.6. Set `CHAT_MODEL` to use another, for example `claude-haiku-5-5` for a much lower cost.

To try the AI locally, put the key in `.env.local`, which Git ignores.

## Contact form
Messages are emailed through [Resend](https://resend.com/), which has a free plan.
1. Sign up **with the email address that should receive the messages**. Until you verify a domain, Resend delivers only to that address.
2. Create an API key with sending access, and set it as `RESEND_API_KEY` in the Vercel project settings.

Optional settings: `CONTACT_TO` (a different inbox) and `CONTACT_FROM` (a sender on your own verified domain, such as `Portfolio <hello@anjanshrestha1.com.np>`). To try it locally, put the key in `.env.local`. Without a key, the form offers to open the message in the visitor's own email app.

## Deploying
Vercel builds with `npm run build:deploy` (Next.js preset): it runs the tests, records the result for the "Last shipped" card, and builds. A failing test stops the deploy.

## Project screenshots
Put images in `public/projects/<project id>/` (see `public/projects/README.md`). A `thumbnail.png` becomes the card; the rest become the gallery.

## Games
The Playground (`src/components/playground/`) holds eight games (Logical Mind, Action Rush, Memory Master, Neon Dash, Sky Strike, Code Breaker, plus the 3D Canyon Flight and Last Stand built with three.js, which load only when opened). Their rules live in `src/lib/{puzzles,rush,memory,dash,strike,code,canyon,arena}.ts`, with tests. Scores are saved in the visitor's browser only.

## Avatar
Change `scripts/avatar.config.mjs` and run `npm run avatar`. To refresh the still pictures, run `npm run build`, then `npm run preview -- --port 4317`, and in another terminal `node scripts/render-avatar.mjs` (needs Chrome). You can also replace `public/models/avatar.glb`; moods use the nodes `Head`, `Body`, `Arm`, `LidL`, `LidR`, `BrowL`, `BrowR`, `Lips`, `Mouth` and `Teeth`, and skip any that are missing.
