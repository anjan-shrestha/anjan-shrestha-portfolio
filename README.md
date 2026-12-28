# Anjan Shrestha portfolio

React, TypeScript, Vite, Tailwind CSS, Motion and React Three Fiber. See [PROJECT_LOG.md](PROJECT_LOG.md) for how it works and why.

```sh
npm install
npm run dev     # site at http://localhost:5173, editor at http://localhost:5173/admin/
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
Vercel builds with `npm run build:deploy`: it runs the tests, records the result for the "Last shipped" card, and builds. A failing test stops the deploy.

## Avatar
Change `scripts/avatar.config.mjs` and run `npm run avatar`. To refresh the still pictures, run `npm run build`, then `npm run preview -- --port 4317`, and in another terminal `node scripts/render-avatar.mjs` (needs Chrome). You can also replace `public/models/avatar.glb`; moods use the nodes `Head`, `Body`, `Arm`, `LidL`, `LidR`, `BrowL`, `BrowR`, `Lips`, `Mouth` and `Teeth`, and skip any that are missing.
