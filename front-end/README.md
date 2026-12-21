<p align="center">
  <a href="../README.md">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../front-end/public/brand/logo-dark.svg">
      <img alt="Aegir" src="../front-end/public/brand/logo-light.svg" width="140">
    </picture>
  </a>
</p>

<h1 align="center">The front end</h1>

<p align="center"><em>Behind the walls of Aegir: every room the guest walks through.</em></p>

<p align="center"><a href="../README.md">Aegir</a> · <strong>English</strong> · <a href="README.pt-BR.md">Português</a></p>

<p align="center">
  <img alt="Next.js 15.5" src="https://img.shields.io/badge/Next.js-15.5-171614?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-171614?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-171614?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Sass 1.80+" src="https://img.shields.io/badge/Sass-1.80%2B-171614?style=flat-square&logo=sass&logoColor=white">
  <img alt="GSAP 3" src="https://img.shields.io/badge/GSAP-3-171614?style=flat-square&logo=greensock&logoColor=white">
</p>

This folder is the whole website. Inside the container it is bind-mounted at
`/app` (see [`docker/`](../docker/README.md)), so what you edit here is what runs.

### What lives here

| What the guest sees | Where it is built |
|---------------------|-------------------|
| The landing: Abertura, Percurso, Onde dormir, Sol a sol, A ilha and Galeria, a side index on desktop, a progress bar on phone and tablet, and a footer (Simples, Hélice or Concha) chosen in Settings | `app/(landing)/landing-layout/` |
| The TV: a curved coverflow driven by the remote, with booking inside it (on a TV, or with `#tv` at the end of the address) | `app/(landing)/landing-tv/` |
| The catalogue and the suite page (`/acomodacoes`, `/acomodacoes/<codigo>`), in a desktop and a phone version, with hold to book | `app/acomodacoes/` |
| The guest's stays (`/minhas-reservas`): the next stay as a cover, tickets, cancel by holding a button up to 72 h before check-in, PIX | `app/minhas-reservas/` |
| The account (`/dados-da-conta`): name, e-mail (confirmed at `/confirmar-email`), password, deleting the account | `app/dados-da-conta/` |
| The pages opened by e-mails and by the PIX code: `/redefinir-senha`, `/confirmar-email`, `/pix` | their route folders |
| The header by route, the Settings and Account panels, the curtain between pages, the API client | `app/_shared/` |

Sign-in, sign-up, password recovery and the session renewal all use the API.
`/ambientes-3d` stays switched off until the 3D scenes exist. The state of
every check is in [Current status](#current-status).

---

## Folder structure

Everything lives in `app/`. Folders starting with `_` are **private** (never
routes), and `(name)` is a **route group** (not in the URL). **Only folders that
become a URL segment are Portuguese**; everything else is **English**.

```
front-end/
├── package.json · pnpm-workspace.yaml · next.config.ts · tsconfig.json
├── public/
│   ├── photos/ (+ thumbs/)              # hotel and island photos in .webp (and thumbnails)
│   ├── photos-hd/                       # 3840 px versions of the hotel photos (suite page)
│   ├── videos/settings/                 # Settings demo videos (.webm + .mp4)
│   ├── brand/                           # the logo (hippocampus + AEGIR), light and dark, used by the root README
│   └── scenes/                          # reserved for the 3D .glb files (empty for now)
└── app/
    ├── layout.tsx                       # root: fonts, <html lang="pt-BR">, theme + Settings scripts, providers
    ├── favicon.ico · apple-icon.png · icon.svg  # the site icon (a hippocampus), read by Next on its own
    ├── not-found.tsx · error.tsx        # the 404 and the error page (StatusPage card), not indexed
    ├── (landing)/                       # landing  →  /
    │   ├── page.tsx · page.module.scss   # SiteLoader + LandingScreen (normal or TV landing)
    │   ├── landing-layout/
    │   │   ├── LandingMain/             #   sections/ (Opening + Journey, Suites, Compare, Day, Island:
    │   │   │                            #   Milos map, Gallery: pile of prints + GalleryDetail/) · main-utils/ · main-hooks/ · aside/
    │   │   ├── LandingFooter/           #   FooterFragments/ (helix · shell) · footer-utils/
    │   │   ├── overlays/                #   ProgressBar/ · ScrollCue/ ("Role para baixo") · SuiteViewer/ (photos + details)
    │   │   ├── LandingScreen/           #   picks the normal or the TV landing
    │   │   └── PhotoFragment/           #   a photo in fragments (sections, footer, SuiteViewer)
    │   └── landing-tv/                  # the TV landing: TvLanding/ · TvArc/ · TvSection/ · TvIsland/ · IslandMini/
    │                                    #   TvBooking/ · TvBookingPanel/ (the booking mode, "Sua reserva")
    │                                    #   tv-chapters · tv-scroll (▼ ▲ scroll the text that does not fit)
    ├── ambientes-3d/                    # switched off (no page.tsx) — scaffold for the 3D route
    ├── acomodacoes/                     # /acomodacoes (the API catalogue: suite in focus + photo rail)
    │   ├── accommodations-layout/       #   AccommodationsMain/ · SuiteFeature/ · SuiteText/ · SuiteRail/ · TvRedirect/ · accommodations-utils
    │   └── [codigo]/                    #   /acomodacoes/<codigo>: the suite page
    │       ├── booking-layout/          #     BookingMain/ (state) · BookingScreen/ (picks phone or desktop) · BookingDesktop/
    │       │                            #     BookingCapsule/ · BookingSkeleton/
    │       └── booking-mobile/          #     BookingMobile/ · SuiteThumbs/ · DetailsPanel/ · SuiteDetailsTabs/
    ├── confirmar-email/                 # /confirmar-email (the e-mail change link: confirms the new e-mail, via API)
    ├── dados-da-conta/                  # /dados-da-conta (change the name, the e-mail and the password, delete the account, via API)
    │   ├── account-data-layout/         #   AccountDataMain/ · DataCard/ · DataField/ · NameCard/ · EmailCard/ · PasswordCard/ · DeleteCard/ …
    │   └── account-data-hooks/          #   useCardKeys (the remote's keys over the cards)
    ├── minhas-reservas/                 # /minhas-reservas (the guest's bookings, from the API)
    │   ├── my-bookings-layout/          #   MyBookingsMain/ · NextStayCover/ · BookingTicket/ · BookingGroup/ · CancelledList/
    │   │                                #   MyBookingsTv/ · TvPostcard/ (TV) · BookingsEmpty/ · PixPanel/ · cancel-deadline · my-bookings-utils
    │   └── my-bookings-hooks/           #   useCancelFlow · usePixFlow
    ├── pix/                             # /pix (the PIX link: confirms the payment, via API)
    ├── redefinir-senha/                 # /redefinir-senha (password reset via API)
    ├── _shared/                         # shared by every route
    │   ├── site-header/                 #   SiteHeaderLayout/ · SiteHeaderMobile/ · SiteHeaderMobileAccount/ · SiteHeaderDesktop/
    │   │                                #   SiteHeaderTv/ · SiteHeaderBooking/ · ActiveSectionProvider/ · header-hooks/ · header-utils/
    │   ├── catalog/                     #   CatalogProvider/ (one catalogue fetch per screen, + useCatalog) · CatalogStatus/ · FactList/ · catalog-shards
    │   ├── booking/                     #   the stay, shared by the suite page and the TV booking mode: BookingStage/ · SuiteDrawers/ · SuiteFacts/
    │   │                                #   SuiteChooser/ · DatePopover/ · GuestStepper/ · BookingTab/ · HoldButton/ · PanelContent/
    │   │                                #   booking-hooks/ (useBookingState) · booking-utils/ (booking-view, suite-sections, booking-state, booking-dates, next-stay…)
    │   ├── forms/                       #   AccountField/ · FeedbackButton/ · RevealButton/ · FieldError/ · account-rules · form-feedback
    │   ├── status-page/                 #   StatusPage/ (the card of the 404 and the error page)
    │   ├── text/                        #   VanishText/ (text that comes and goes letter by letter or word by word)
    │   ├── hold/                        #   hold-machine (the one hold machine) · DangerHoldButton/ (hold to confirm: delete the account, cancel a booking)
    │   ├── panels/                      #   PanelProvider/ · SidePanel/ · settings-panel/ (also kept in the account when signed in) · account-panel/
    │   ├── settings-capsule/            #   fixed Theme + Settings capsule
    │   ├── smooth-scroll/               #   SmoothScrollProvider (Lenis + ScrollTrigger) · keyboard-scroll
    │   ├── auth/                        #   AuthProvider/ (session from the API) · GuestAvatar/ · ProfileIcon/ · guest profile (phrase, cover, photo)
    │   ├── overlays/                    #   SectionCurtain/ · CurtainLink/ (page link behind the curtain) · CustomCursor/ · TouchEffect/ · SiteLoader/ (loading screen)
    │   └── lib/                         #   gsap · motion · scroll-frame · section-nav · header-bottom · pages · dates · two-digits
    │                                    #   link-token + useLinkToken (the #token= of an e-mail link) · device/header-cut + usePhoneHeader
    │                                    #   keyboard · device/ (pointer-kind, usePointerKind, useTvMode, tv-detect, tv-script…,
    │                                    #   spatial-nav + useSpatialKeys: the remote's arrows · useIdleHint: the TV key hint)
    │                                    #   dialog/ (useModalFocus: inert outside, Tab trap, Esc, focus back)
    │                                    #   data/ (places, suite-details, place-notes, photos, day-moments, hotel-info, island…)
    │                                    #   api/ (client.ts, schema.d.ts · endpoints/accommodations, auth, appearance, bookings, payments, preferences · hooks/useAccommodationTypes, useBookings, useNextBooking, useRecentBookings, useRefreshOnReturn)
    └── _styles/                         # GLOBAL SCSS ONLY: main.scss · base/ · tools/
```

Some files are still empty on purpose (future work): `_shared/lib/api/core/types.ts`,
`_shared/lib/api/endpoints/chat.ts`,
`account-utils/social-items.ts`, `redefinir-senha/page.module.scss`, and the
components of `ambientes-3d`.

### Structure rules

1. **Routes are the folders of `app/` that have a `page.tsx`.** Keep it thin and
   import the UI from the sibling `*-layout` folder (e.g. `landing-layout/LandingMain`).
   Shared UI that belongs to no single route goes in `_shared/`.
2. **Language.** Only folders that become a URL segment are Portuguese
   (lowercase, hyphenated, no accents). Everything else — folders, files,
   functions, props, SCSS classes — is English. On-screen text and code comments
   are Portuguese.
3. **One folder per component**, holding `Name.tsx` + `Name.module.scss`. These
   have no `.module.scss`:
   - `layout.tsx`;
   - the providers (`PanelProvider`, `SettingsProvider`, `AuthProvider`,
     `SmoothScrollProvider`, `ActiveSectionProvider`,
     `CatalogProvider`);
   - `LandingScreen`, `BookingScreen`, `BookingDesktop`, `HeaderIcons` (an
     icon collection), `SectionLink`, `CurtainLink`, `TvRedirect`, `FieldError`
     and `SceneCanvas`;
   - plain `.ts` modules.
4. **One place per fact.**
   - Places and photos: `lib/data/places.ts`.
   - What the API does not send about each accommodation type (extra photos,
     plan, units): `suite-details.ts`, by the API `codigo`. Name, capacity,
     main photo and description live only in the API.
   - Hotel totals (keys, categories): the text writes none, and never a
     hard-coded one.
   - Gallery: `photos.ts` (no filters; the pile and the detail read it).
   - "Sol a sol": `day-moments.ts`.
   - Address, contact, hours and policies: `hotel-info.ts` (also the hotel's
     time zone, `HOTEL_ZONE`, and the check-in hour, `CHECK_IN_HOUR`).
   - Calendar days and the countdown ("Hoje", "Amanhã", "Em N dias"):
     `lib/dates.ts`; "07": `lib/two-digits.ts`; plurals: `plural()` in
     `number-words.ts`.
   - The short note under each place and suite: `place-notes.ts`.
   - "A ilha" (Milos): `island.ts`.
   - Menu items: `header-items.ts`.
   - Page paths and the "Reservar" button: `pages.ts`.
   - Accommodation types and nightly rates: the API catalogue
     (`useAccommodationTypes()`), on `/acomodacoes`, in the landing's Suites
     and Compare sections, the footer and the TV (one fetch for the whole
     landing, in `CatalogProvider`; on `/acomodacoes` the root layout holds
     it, shared with the header's steps). Every "Reservar" goes to
     `/acomodacoes` (`CTA` in `pages.ts`), and a suite's page address comes
     from `suitePage(code)` in the same file.
   - "Fotos e detalhes" (Suites and Compare) opens the suite viewer
     (`overlays/SuiteViewer/`) with the same data. The extra photos, plan and
     tech of each type come from `suite-details.ts`.
   - The TV landing reads the same data.
5. **`_shared/lib/api/` is the only place that talks to the backend.** Use the
   `client` from `core/client.ts`; components never call `fetch` directly.
6. **`_styles/` is global-only and small.** It holds the reset, the `:root`
   variables, typography, Settings (`_settings.scss`), the TV landing (`_tv.scss`)
   and `tools/` (variables, mixins, breakpoints).
7. **Path alias:** `@/` → the `front-end/` root.
8. **Server components by default.** Use `"use client"` only where you need state,
   effects or browser APIs.
9. **No empty `page.tsx` / `layout.tsx` / `loading.tsx`.** An empty file is
   *not a module* and breaks `next build`.

---

## TV landing

- **When it appears.** `LandingScreen` decides which landing to show. On a TV
  (detected by `lib/device/tv-detect.ts` from the user agent, or because only the
  arrow keys exist), or with `#tv` at the end of the address, the long page is
  replaced by `TvLanding`, a curved coverflow of the sections.
- **No visible swap.** The server always renders the normal landing. The swap
  happens under the loading screen, so nobody sees it. It is decided once, on
  load; after that, only adding or removing `#tv` changes it.
- **What the TV page does.** It marks `<html data-tv-landing>`, so `_tv.scss`
  locks the page scroll and hides the header.
- **TV styles on every page.** A small `<head>` script (`lib/device/tv-script.ts`)
  marks `<html data-tv>` before the first paint, on a TV or with `#tv`. The
  header and the panels follow that marker, not the screen width, so a 2560 px
  monitor keeps the desktop header. On a TV, their size follows the screen too:
  a TV that reports 960 px shows the same header as a 1920 px one, at half the
  size.
- **The remote.** The arrows move between sections, and "Back" works with the
  Samsung and LG remotes. ▲ on the arc reaches "Reservar", the account and the
  Theme/Settings capsule. Inside a section, ▼ ▲ scroll the text that does not
  fit (`tv-scroll.ts`): on the TV no text is cut or ends in an ellipsis. The
  key hint hides on the first key and returns after 6 s idle (`useIdleHint`).
- **The "Modo TV" switch** (Settings, section "Tela") is for testing only. It
  shows on `/`, `/acomodacoes` and the suite page, and never in the production
  build. `#tv` works everywhere.
- **Booking on the TV.** It happens inside the TV landing, with no route
  change: "Reservar" opens "Onde dormir", and OK on a suite opens the booking
  mode (`landing-tv/TvBooking/`). There each arrow goes to the nearest control
  in that direction (`lib/device/useSpatialKeys.ts` + `spatial-nav.ts`), the
  calendar opens inside the "Sua reserva" panel, and Back closes what is open
  before leaving. On a TV, `/acomodacoes` and the suite page only hand over to
  it (`TvRedirect` + `lib/device/tv-booking-request.ts`).

---

## SCSS

- **Global:** `app/_styles/main.scss`, imported **once** in `app/layout.tsx`.
- **Scoped:** `Thing.module.scss` next to `Thing.tsx`
  (`import styles from "./Thing.module.scss"`, camelCase classes). Use nesting that
  follows the HTML, `&` for states, `$` variables and mixins with arguments.
- **Tools:** any module can write `@use "tools/mixins" as *;`, because
  `next.config.ts` sets `sassOptions.includePaths: [app/_styles]`.
- **Fonts:** `--font-title`, `--font-body` and `--font-mono` already carry their
  fallbacks; just write `font-family: var(--font-body);`. Settings swaps those
  three variables (`data-font` in `_settings.scss`).
- **Hover:** goes inside `@media (hover: hover)`, so touch screens don't keep a
  "stuck" hover.
- **Live Sass Compiler:** the dev-container's compiler is **optional**. It only
  builds the global sheet into `app/_styles/css/` (git-ignored). The app never
  reads it.

---

## Running

```bash
cd ../docker
docker compose up --build
```

To use the real API in development, start the backend on port `8000` first, then
the website. Next forwards `/api/*` to `API_URL` (default `http://localhost:8000`;
in Docker, `http://host.docker.internal:8000`). This only happens in `pnpm dev`,
never in the production build. The backend's `AUTH_ORIGIN` must be
`http://localhost:5173`.

Scripts (`package.json`):

| Script | Command | Note |
|--------|---------|------|
| `pnpm dev` | `next dev` | flags are `-p/--port` and `-H/--hostname` — **not** `--host` |
| `pnpm build` | `next build` | produces `.next/standalone` (`output: "standalone"`) |
| `pnpm start` | `next start` | serves the build (with standalone, Next recommends `node .next/standalone/server.js`) |
| `pnpm typecheck` | `tsc --noEmit` | checks types without emitting files (test files included) |
| `pnpm test` | `vitest run` | runs every test once and exits |
| `pnpm test:watch` | `vitest` | reruns the tests on each save |
| `pnpm api:types` | `openapi-typescript http://localhost:5173/api/openapi.json -o app/_shared/lib/api/core/schema.d.ts` | regenerates the API types; needs the backend and `pnpm dev` running |

Inside Docker, run them with `docker compose exec website pnpm test`. Each test
lives next to the file it tests (`foo.ts` + `foo.test.ts`).

The API types (`schema.d.ts`) are generated from the backend's OpenAPI and committed.
After the backend contract changes, start both servers and run
`docker compose exec website pnpm api:types` (or `pnpm api:types` in `front-end/`
without Docker), then commit the file. To call the API, use the typed `client` in
`app/_shared/lib/api/core/client.ts` through the wrappers in `app/_shared/lib/api/endpoints/`
and the hooks in `app/_shared/lib/api/hooks/`, never a direct `fetch`.

There is no `lint` script. ESLint is not installed, and `next lint` is
deprecated in Next 15.5.

---

## Current status

| Check | Last verified | Result |
|-------|---------------|--------|
| `pnpm typecheck` | 2026-12-08 | OK (test files included) |
| `pnpm test` | 2026-12-08 | 1493 tests in 169 files |
| `pnpm build` | 2026-12-08 | routes `/`, `/_not-found`, `/acomodacoes`, `/acomodacoes/[codigo]`, `/confirmar-email`, `/dados-da-conta`, `/minhas-reservas`, `/pix`, `/redefinir-senha` |
| Standalone server (`node server.js`, same as the Docker `production` stage) | 2026-11-14 | `/` 200 · `/ambientes-3d` 404 |
| Hot reload in Docker | 2026-11-13 | `WATCHPACK_POLLING=true` in compose |
| `/api` proxy in development | 2026-11-29 | `/api/health` answers the backend's `{"status":"ok"}`; `next build` has no rewrites |
| Loading screen: no hydration error, reduced motion, no JavaScript | 2026-11-15 | OK |
| Landing on phone, tablet, desktop and TV, light/dark, text Normal/Large/Larger | 2026-11-14 | no horizontal page scroll (the suite comparison scrolls inside itself on phones, on purpose) |

The loading screen appears on **every visit and every reload**. It does not appear
again when you come back to `/` through an internal link.

**Installed:** Next 15.5, React 19, Sass, TypeScript 5, GSAP 3 + @gsap/react 2
(ScrollTrigger), Lenis 1 and openapi-fetch 0.17 (the API client). For development:
openapi-typescript 7 (API types), Vitest 5, jsdom and Testing Library.

**Not installed** (add when needed, ask first): react-three-fiber / three / drei,
ESLint, Prettier, Stylelint.

---

## Conventions

- **Components:** `PascalCase.tsx`, default export. Plain modules
  (`header-items.ts`, `photos.ts`): `kebab-case.ts`.
- **Hooks:** `useThing.ts`, one hook per file.
- **Styles:** `Thing.module.scss` beside the component; globals only in `app/_styles/`.
- **Imports:** a file in another folder always comes through `@/` and its full
  path (`@/app/…`), never `../`. `./` is only for the same folder (the
  component's own `.module.scss`, the file a test tests).
  The exception is the files `next.config.ts` imports (`photo-quality.ts`,
  `data/photo-paths.ts`): they use relative paths, because Next loads the
  config with a plain `require` that does not know `@/`.
- **Photos:** always go through `photoSrc()` / `thumbSrc()` from `places.ts`, never
  a hand-written path. The one exception is the API's `foto_url` (on `/acomodacoes`,
  the landing and the TV), which is used as it comes.
- **Readability:** inside a file: imports, types, constants, helpers, the main export last.
  Explicit return types on top-level functions in `.ts` files. Comments in Portuguese, one
  `/* */` block above each function, saying why. A readability pass and a behaviour change
  never share a commit.

---

## Related docs

[Aegir](../README.md) ·
[Contribution workflow](../.github/CONTRIBUTING.md) ·
[docker/](../docker/README.md) ·
[.devcontainer/](../.devcontainer/README.md) ·
[Português](README.pt-BR.md)
