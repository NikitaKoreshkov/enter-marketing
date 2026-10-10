<div align="center">

# Enter Marketing

**A digital-agency site whose first screen is a WebGPU shader, not a stock video.**
Three.js TSL headline over a hero reel, Lenis + GSAP scroll, seven industry verticals
with real case charts, and a client cabinet on hand-rolled JWT sessions.

**Demo:** [enter-marketing.vercel.app](https://enter-marketing.vercel.app)

![Next.js](https://img.shields.io/badge/next.js-App%20Router-black?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-on-red?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/WebGPU-three.js%20%2B%20TSL-f1b200)
![GSAP](https://img.shields.io/badge/scroll-Lenis%20%2B%20GSAP-8cc4c3)
![Auth](https://img.shields.io/badge/auth-own%20JWT%20%2B%20bcrypt-blueviolet)
![LOC](https://img.shields.io/badge/TypeScript-20.5k%20lines-blue)
![License](https://img.shields.io/badge/license-all%20rights%20reserved-red)

</div>

---

<table>
  <tr>
    <td width="50%"><img src=".github/assets/hero.jpg" alt="First screen: shader headline over the hero reel" /></td>
    <td width="50%"><img src=".github/assets/cases.jpg" alt="Cases section with growth charts" /></td>
  </tr>
  <tr>
    <td><img src=".github/assets/login.jpg" alt="Client cabinet login" /></td>
    <td align="center"><img src=".github/assets/mobile-hero.jpg" alt="First screen on a 390px viewport" width="300" /></td>
  </tr>
</table>

Captured from the deployed demo. Note the brand difference described below: the demo
still renders Enter Marketing, while this repository's code renders LUNO.

## The problem

Agency sites have a credibility problem: the page that sells "we build great
products" is usually a bought template with a bought transition. This build exists
to make the first screen the argument — a real-time shader headline that reacts to
the page, running inside a frame budget, on top of a marketing site that still has
to load fast on a phone.

The second problem is the sales handoff. Enquiries from an agency site go cold in a
mailbox, so this build ships a client cabinet: registration, company profile, orders
and support tickets, with sessions the site owns rather than a third-party auth
provider.

## What this is (and what it isn't)

**This is the shader/GSAP build.** Its sibling
[`enter-marketing-site`](https://github.com/NikitaKoreshkov/enter-marketing-site)
removed all motion code and added the admin case editor. Neither is a superset of
the other — see "How this differs from enter-marketing-site" below.

**The brand in this repository is LUNO.** `app/layout.tsx:25` sets
`title: "LUNO — digital-агентство полного цикла"`, the header and footer render
`LunoLogo`, and the socials point at `luno.bereau`. The deployed demo above was
built 75 days earlier and still serves the Enter Marketing brand — which is why
`/offer` returns 404 there while it exists in this tree. Treat the deployment as a
motion reference and this repository as the current source.

**Auth is not delegated.** `jose` HS256 tokens (`lib/auth/jwt.ts`), `bcryptjs` at
12 rounds (`lib/auth/password.ts`), one cookie `enter_session`, and no
`middleware.ts`: `/profile` is guarded server-side by `getCurrentUser()` + redirect
(`app/profile/page.tsx:16-20`).

## The motion engine

```
components/smooth-scroll-provider.tsx   Lenis instance on window.__lenisInstance
                                        + a global lenisSmoothScrollTo(element|px)
lib/use-premium-scroll.ts               the scroll orchestration hook
components/home/
  hero-section.tsx                      <video> hero reel + the shader mount
  destructive-headline-scene.ts         THREE.WebGPURenderer, NoToneMapping,
                                        TSL nodes for the headline destruction
  niches-section.tsx                    per-card liquid shader, gated twice:
                                        matchMedia(CARD_LIQUID_MQ) and
                                        (prefers-reduced-motion: reduce),
                                        plus a (max-width: 720px) branch
  services-panel-glass.tsx              (pointer: coarse) → cheaper path
  results-section.tsx                   GSAP timelines via useGSAP
@paper-design/shaders-react             runtime shader components (npm)
vendor/paper-design-shaders/            Apache-2.0 source, kept for reference,
                                        excluded from deploys by .vercelignore
```

Three separate capability checks — reduced-motion, viewport width and pointer type —
decide what a given device renders. The reason is boring and real: the same scene
that reads as premium on a laptop is a stutter on a mid-range phone, and a stutter
costs enquiries.

## Feature map

| Area | Where | What it does |
|---|---|---|
| Shader headline | `components/home/destructive-headline-scene.ts` | WebGPU/TSL text destruction over the hero reel |
| Smooth scroll | `components/smooth-scroll-provider.tsx`, `lib/use-premium-scroll.ts` | Lenis + GSAP, with an imperative scroll API on `window` |
| Verticals | `public/niches/{beauty,clinics,companies,ecommerce,fitness,logos,restaurants}` | 7 industries, each with its own imagery set |
| Cases | `app/cases/CasesClient.tsx` | case cards with `recharts` growth charts |
| Cabinet | `app/{login,register,forgot-password,profile}` | 9 auth endpoints + 5 profile endpoints |
| Sessions | `lib/auth/{jwt,password,routes}` | HS256 cookie session, bcrypt-12, `enter_session` |
| Offer / legal | `app/offer`, `app/privacy` | public terms and offer page |
| Debug | `app/test-scroll/page.tsx` | 300vh scroll harness that logs `__lenisInstance` — a dev tool that ships |

## Stack and size

| 20 473 | 122 | 9 | 14 | 7 323 | 45 |
| --- | --- | --- | --- | --- | --- |
| lines of TS/TSX (excluding `vendor/`) | source files | pages | API routes | lines of CSS | components |

Next.js App Router, TypeScript, Tailwind. Motion: `three` (WebGPU + TSL), `gsap`,
`@gsap/react`, `lenis`, `framer-motion`, `@use-gesture/react`, `swiper`,
`@paper-design/shaders-react`. Data: `pg`, `nodemailer`, `recharts`. Auth: `jose`,
`bcryptjs`. `vendor/paper-design-shaders/` is a vendored **Apache-2.0** copy with its
`LICENSE` and `NOTICE` intact; other third-party components in `components/` carry
their own `LICENSE-vendor.md` notices (MIT, and MIT-with-Commons-Clause for the
react-bits pieces) — those notices are deliberately preserved.

## Run it

```bash
git clone https://github.com/NikitaKoreshkov/enter-marketing && cd enter-marketing
npm install
npm run dev               # http://localhost:3000
```

The public pages render with no environment at all. The cabinet needs `AUTH_SECRET`
and a `DATABASE_URL`; mail needs the SMTP variables. Without Google OAuth configured
the login page redirects back with `?error=google_config` instead of half-working.

## How this differs from enter-marketing-site

| | `enter-marketing` (this repo) | `enter-marketing-site` |
|---|---|---|
| First screen | WebGPU shader + hero reel + Lenis/GSAP | static hero, `framer-motion` only |
| Admin | none | `/admin` case editor, media upload, reorder |
| Content source | in-code | Postgres `site_cases` (JSONB), 125 seeded cases |
| Pages / API routes | 9 / 14 | 10 / 19 |
| TS/TSX lines | 20,473 | 11,296 |
| Brand in code | LUNO (rebrand landed) | Enter Marketing |
| Deployment | `enter-marketing.vercel.app` | not deployed |

## Known limits

- **`next.config.ts` sets `ignoreBuildErrors: true`.** Type errors do not fail the
  build. That is a deliberate escape hatch for shipping motion work fast, and it is
  the first thing to remove if this codebase grows.
- **`/test-scroll` is a debug page and it is publicly deployed** — no env gate, no
  nav link. Harmless, but it is not production content.
- **No `middleware.ts`**, so route protection lives in each page and API handler.
  It is consistent today; it is also easy to forget on a new route.
- **The README of the sibling repo claims admin protection in `middleware.ts` — that
  file does not exist in either build.** Guards are `getCurrentUser()` /
  `requireAdminUser()` in server code.
- **No automated tests.** Motion correctness is verified visually; the 14 auth and
  profile endpoints by hand.
- **Vendored shader source is not compiled here** — the app imports the npm package;
  `vendor/` is reference and is excluded from deploys.

## Коротко по-русски

Сайт digital-агентства, где первый экран — не купленный шаблон, а живой WebGPU-шейдер
на three.js с TSL-нодами поверх hero-роликом, а весь скролл идёт через Lenis и GSAP.
Три отдельные проверки возможностей решают, что реально рендерится на конкретном
устройстве: `prefers-reduced-motion`, ширина до 720 px и `pointer: coarse` — потому что
та же сцена, которая выглядит дорого на ноутбуке, дёргается на среднем телефоне и
стоимость этого дёрганья — холодные заявки. Семь отраслевых вертикалей со своими
подборками фото, кейсы с графиками роста на recharts, кабинет клиента на собственных
JWT-сессиях (`jose` HS256, bcrypt 12 раундов, кука `enter_session`) без middleware:
`/profile` защищён редиректом прямо в серверном компоненте. В коде этого репозитория
бренд уже переехал на LUNO (`app/layout.tsx:25`), а задеплоенное демо старше на 75
дней и всё ещё отдаёт Enter Marketing — поэтому, например, `/offer` на демо отвечает
404, хотя в дереве страница есть. Соседний репозиторий `enter-marketing-site` — это та
же витрина без шейдеров и GSAP, зато с админкой кейсов и загрузкой медиа в Postgres.
Из честных минусов: сборка идёт с `ignoreBuildErrors: true`, отладочная страница
`/test-scroll` попадает в прод, тестов нет, а защита роутов размазана по обработчикам
вместо одного слоя.

## Rights

© 2026 Nikita Koreshkov. Portfolio piece, all rights reserved. Agency brand
assets, case imagery and client names belong to their owners. Third-party shader
and component sources remain under their own licenses — see `vendor/paper-design-shaders/LICENSE`
and the `LICENSE-vendor.md` files next to the components that use them.
