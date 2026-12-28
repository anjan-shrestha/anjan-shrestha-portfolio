// Collects technology logos from Simple Icons into public/logos.svg, with names and colors in src/logos.json.
// To add one: put its Simple Icons title below (see simpleicons.org), then run `npm run logos`.
import { readFileSync, writeFileSync } from 'node:fs'
const dir = 'node_modules/simple-icons/'
const titles = `React|TypeScript|JavaScript|HTML5|CSS|Sass|Less|Next.js|React Query|TanStack|React Router|React Hook Form|Redux|Redux-Saga|MobX|Formik|Zod|Axios|GraphQL|Apollo GraphQL
Node.js|Express|NestJS|Fastify|MongoDB|Mongoose|MySQL|PostgreSQL|SQLite|Redis|Prisma|Sequelize|JSON Web Tokens|Socket.io|WebRTC|Firebase|Supabase|Appwrite|Strapi|Sanity|Contentful|WordPress
Tailwind CSS|MUI|Ant Design|shadcn/ui|Radix UI|Chakra UI|Bootstrap|Styled Components|Framer|Three.js|D3|Chart.js|Figma|Storybook
Vite|Webpack|Rollup.js|Babel|ESLint|Prettier|npm|pnpm|Yarn|Turborepo|Nx|Git|GitHub|GitLab|Bitbucket|GitHub Actions|Jenkins|Docker|Kubernetes|Nginx|Linux|Vercel|Netlify|Cloudflare|DigitalOcean|Jira|Postman|Swagger|Sentry
Jest|Vitest|Cypress|Testing Library|Vue.js|Nuxt|Angular|Svelte|Astro|Remix|jQuery|Electron|Expo|Flutter|Dart|Kotlin|Swift|Python|Django|Flask|FastAPI|PHP|Laravel|Go|Rust|Ruby|.NET|Spring Boot|Stripe|Claude|Anthropic`.split(/[|\n]/)
const also = {
  css: ['css3'], html5: ['html'], javascript: ['js'], typescript: ['ts'], sass: ['scss'], reactquery: ['tanstackquery'], redux: ['reduxtoolkit', 'rtk', 'rtkquery'],
  mui: ['materialui'], jsonwebtokens: ['jwt'], figma: ['figmatoui'], nodedotjs: ['node'], express: ['expressjs'], nextdotjs: ['next'], mongodb: ['mongo'], tailwindcss: ['tailwind'],
  shadcnui: ['shadcn'], antdesign: ['antd'], postgresql: ['postgres'], threedotjs: ['three', 'reactthreefiber'], react: ['reactjs', 'reactnative'], vuedotjs: ['vue'],
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const icons = JSON.parse(readFileSync(`${dir}data/simple-icons.json`, 'utf8'))
const symbols = [], map = {}
for (const title of titles) {
  const icon = icons.find((i) => i.title === title)
  if (!icon) { console.warn('Not in Simple Icons:', title); continue }
  symbols.push(`<symbol id="${icon.slug}" viewBox="0 0 24 24"><path d="${readFileSync(`${dir}icons/${icon.slug}.svg`, 'utf8').match(/ d="([^"]+)"/)[1]}"/></symbol>`)
  for (const name of [norm(title), ...(also[icon.slug] ?? [])]) map[name] = [icon.slug, `#${icon.hex}`]
}
writeFileSync('public/logos.svg', `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`)
writeFileSync('src/logos.json', JSON.stringify(map).replace(/\],/g, '],\n') + '\n')
console.log(symbols.length, 'logos')
