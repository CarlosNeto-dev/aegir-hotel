# CLAUDE.md — `front-end/`

Agent notes for the web client. Root guidance: [`../CLAUDE.md`](../CLAUDE.md).

> The stack is **Next.js 15 (App Router) + pnpm**. This file is the source of truth
> for `front-end/`.

## State (checked 2026-12-08: `tsc --noEmit` and `vitest run` (1493 tests in 169 files) and `next build` (production target) pass)

The standalone `node server.js` was last checked on 2026-11-14. Run it again
before claiming the production image is green.

- **Landing `/` is built.** It has:
  - a header for mobile, desktop and TV;
  - main: 6 sections (Opening with Journey inside, Suites, Compare, Day,
    Island, Gallery), plus the aside (desktop, from 1100px) and the
    progress bar (only below 1100px; it has no Settings switch). The aside
    (`aside/MainAside/`) is a "fio de luz": a hairline from the first to the
    last stop (one per section) that fills with the scroll of the whole page
    (`aside-light.ts`, pure and tested, on the same `READING_LINE` as the
    header); each stop turns dark when the fill reaches it. Only the stops
    take clicks; a label shows on hover or focus. Reduced motion: the fill
    jumps from stop to stop;
  - a footer, chosen in Settings: "Simples", "Hélice" (id `fragments`,
    the DNA helix) or "Concha" (id `shell`, a nautilus spiral of the same
    fragments; both shapes live in `closing-layout.ts`, and the scene reads
    the shape every frame, so a switch redraws without remounting). The practical
    info (Estadia, Como chegar, Horários) is a WAI-ARIA tab list
    (`footer-utils/FooterInfo/`: automatic activation, arrows / Home / End,
    a 300 ms crossfade while the box animates to the new tab's height).
    The fragments footer is a sticky scene in a wrapper of one screen plus the run
    (`--ft-run`, set on `refreshInit`), not a GSAP pin;
  - the Settings panel;
  - the Account panel. Sign-in, the session on reload and sign-out use the API
    (#58, `AuthProvider` + `endpoints/auth.ts`), and an expired access token is
    renewed by itself (#57, `core/session-refresh.ts`). Sign-up (#59) sends
    name, e-mail and password to `POST /api/auth/register`, checks the API's
    rules on blur (`_shared/forms/account-rules.ts`) and, on success, opens
    Entrar with the e-mail filled in (sign-up does not sign in). Password
    recovery (#60) uses the same password rule (`checkPassword`,
    `PASSWORD_RULE`) on `/redefinir-senha`. The account motion follows the
    prototype:
    - errors sit under each field (`form-error` mixin, a "!" mark) and slide
      in 8px;
    - a refused submit nudges only the first marked field 6px
      (`AccountField` `nudge`), and the status line says "Atenção: confira
      os campos marcados.";
    - the password "Mostrar" of `AccountField` (`_shared/forms/`, shared
      with `/dados-da-conta`'s `DataField`) is `RevealButton`: one name
      ("Mostrar senha", the field in a hidden span) and only `aria-pressed`
      changes (ink and a full underline when on). The error line under a
      field is `FieldError` (`role="alert"`);
    - `FeedbackButton` runs a light around its border while the API answers
      (after 150 ms) and draws a check on success. The view changes only
      after the check (`_shared/forms/form-feedback.ts`). Sign-in holds its
      view with `onHold`, because the session arrives first;
    - a 401 on login says only "E-mail ou senha incorretos." and marks both
      fields, never which one is wrong;
    - moving between views sweeps the "luz na cal" of the suite photos
      (`account-utils/page-turn.ts`). A frozen, inert copy of the whole
      panel (no ids, no shadow) sits over the new view and is wiped away,
      rightward forward, leftward back, so the real panel never changes
      size. Quick toggles chain: each new copy goes under the ones still
      leaving. To or from the signed-in view, with less motion or on TV, it
      only fades;
    - Entrar, Esqueci a senha and E-mail enviado show a short icon list
      (`AccountPerks`, prototype v4) instead of a photo;
    - the signed-in view (`SignedIn`, prototype "Tudo no centro") has a
      cover, the profile photo on its bottom edge, the name, a profile
      phrase (`ProfilePhrase`, up to 80 characters, Enter or blur saves,
      Esc cancels) and the blocks of #188 (A3 + clock R3). Each block is as
      tall as its text (no gap between label and text); only the clock
      stretches into the spare height (a short screen keeps it at its
      minimum and the panel scrolls):
      - `StaysBlock` (Minhas reservas): the count, "A última: <suite>",
        "<dates> · <guests>" and a fanned stack of up to 3 distinct suite
        photos (`account-utils/stays-text.ts`). Data from one
        `GET /api/reservas?tamanho=50` (`useRecentBookings`, same open-panel
        cycle as `useNextBooking`); with a next cursor the count is "50+".
        When the last booking is the one the next-stay strip already shows
        (same id), the block names the stacked suites instead ("A, B e C"),
        so nothing repeats (Neto's choice). Cancelled bookings count, like
        on the page it opens. Loading or error: only the label. No bookings: "Sua primeira estadia
        começa aqui" and a click goes to `/acomodacoes`; otherwise it closes
        the panel and opens `/minhas-reservas` (#154);
      - Dados da conta ("Nome, e-mail, senha", fixed text, what the page
        changes), full width. It is a button (`.door`): it closes the
        panel and opens `/dados-da-conta` (#214). There is no Pagamentos
        block: the PIX lives in each pending booking (#170);
      - `MilosClock` ("Milos agora"): the hotel time (`Europe/Athens`), the
        day, "luz até HH:MM" or "o sol nasce às HH:MM", and a 00h–24h line
        with the daylight span, its past part lit and a "now" dot. Sun times
        come from `lib/sun.ts` (NOAA short formula for Milos, Athens offset
        read from `Intl`, so DST days are right). While the panel is open
        it checks every second and redraws only when the minute changes (a
        60 s timer drifted after sleep); when a sun time sits near an end,
        that "00h"/"24h" label leaves so they never touch (summer, 360 px).
        One sentence for screen readers; the dot's breathing and slide only
        with motion;
      - Sair, a thin full-width bar;
    - above the blocks, the next-stay reminder (#156, `NextStay`, Neto's
      option B): when `GET /api/reservas/proxima` answers 200
      (`fetchNextBooking`; `useNextBooking(layer === "account")` asks each
      time the panel opens, and again when the tab or window comes back
      while it is open, never while it is closed, since the panel stays
      mounted, and keeps the last answer meanwhile), a photo strip of the
      suite with "Em N dias" / "Amanhã" /
      "Hoje", the name and "20 → 24 dez · 2 hóspedes"
      (`_shared/booking/booking-utils/next-stay.ts`, counted on
      `todayInAthens()`, the words from `countdownText` in `lib/dates.ts`,
      the same as the tickets and the postcards). No price
      and no status. 204, an error or loading show nothing, so the panel is
      unchanged. It opens from height 0 (`grid-template-rows` 0fr → 1fr; less
      motion: it only appears) and, when the stay goes away (cancelled), it
      closes the same way before leaving (`transitionend`, or 700 ms). The
      gap to the blocks lives inside the clipped box (`.space`), so the
      closed strip is 0 px tall. The photo fades in when loaded, and a click
      closes the panel and opens `/minhas-reservas`. The text over the photo
      stays light in both themes (dark shade top and bottom). It lives in the
      blocks' view, so the profile picker swaps it out with them. The month
      names live in `lib/dates.ts` (`MONTH_NAMES`), shared with
      `booking-dates.ts`;
    - "Trocar capa" and the photo open `ProfilePicker` in place of the
      blocks, the clock and Sair (not over them). Cover: automatic (day photo in light, night
      photo in dark), 7 Aegir photos or an upload. Photo: the initials (the
      default), 12 line icons ("Traço único"), 8 night-sky icons ("Céu de
      Milos", drawn in `auth/ProfileIcon/`, listed in `profile-catalog.ts`)
      or an upload. Uploads are JPG/PNG/WebP up to 5 MB, shrunk in the
      browser to WebP (`photo-upload.ts`, `UPLOAD_LIMITS`: 320 px / 100 KB
      for the photo, 960 px / 300 KB for the cover, the API limits; the
      quality drops until it fits). Esc closes the picker, not the
      panel;
    - these swaps are never a hard cut (`account-hooks/useSwapMotion.ts`,
      `account-utils/swap-motion.ts`). What is on screen becomes a frozen,
      inert copy in a layer of that part, before React swaps the content.
      Blocks ↔ picker: the old fades in 200 ms while the new grows (97% →
      100%) from the clicked button; closing, the picker copy fades and
      shrinks back to it. Cover and photo: the new one waits until its image
      can be drawn, then settles in (104% / 92% → 100%) over the old copy,
      which leaves only when covered. A click mid-swap freezes that frame,
      so nothing jumps or blinks. Less motion or TV: a 200 ms fade. A
      circle reveal was tried and dropped: clipping boxes of different
      heights left the old cards showing under a short picker. The reservas
      block and Sair sink a little while pressed (`scale: 0.97`);
    - the `SidePanel` body keeps `scrollbar-gutter: stable both-edges`: the
      tall avatar picker made the scrollbar appear and the content narrow
      for a moment;
    - the profile (phrase, cover, avatar) lives in the account, through
      `endpoints/appearance.ts` (`GET`/`PATCH /api/aparencia`, and a binary
      `PUT`/`GET` per image on `/avatar` and `/capa`, backend ADR 0023).
      Each image comes as `{ codigo }` (preset), `{ enviada_em }` (uploaded)
      or `null` (site default); `"codigo" in image` tells the two apart.
      `auth/guest-profile.ts` is pure (types, `toProfile`,
      `toAppearanceChange`); `auth/profile-store.ts` holds the state of the
      signed-in account:
      - one read per account (the header and the panel share it); until it
        answers, the default (initials, automatic cover);
      - a change shows at once and goes back if the API refuses (only the
        parts not changed again meanwhile); `beforeRevert` lets `SignedIn`
        play the soft swap on the way back too;
      - an uploaded image is read through the client (so the 401 refresh
        works), never by `<img src="/api/...">`, and shown from a `blob:`
        URL, released 2 s after it leaves the screen;
      - an unknown preset code falls back to the default;
      - the old `profile:*` keys of `localStorage` (#160) are deleted once
        per visit.
      `useGuestProfile` (`useSyncExternalStore`) keeps the header avatar and
      the panel in step. A refused phrase or image shows an alert line;
  - the "Role para baixo" button (`ScrollCue`).
- **TV landing.** `LandingScreen` swaps the long page for `TvLanding`, a curved
  coverflow of the seven sections, when either is true:
  - the device is a TV (`usePointerKind()` returns `"remote"`), unless the
    Settings "Modo TV" switch turned it off;
  - the URL ends in `#tv`, which lets you preview it on any screen (the
    "Modo TV" switch adds or removes it).

  "A ilha" is the one chapter that is not photo and text: its arc card is the
  relief map (`IslandMini`), and its page is the map full screen (`TvIsland`),
  where the camera flies from place to place and draws the route from the
  hotel.

  On the arc, the top right corner holds "Reservar" and the account circle
  (`HeaderAccount variant="tv"`), in `[data-tv-top]`. "Reservar" opens the
  "Onde dormir" chapter, on the suite of the last booking (else the first).
  Nothing on the TV is clipped or ellipsized: no `line-clamp`, every fact
  and highlight shows, and text that does not fit scrolls with ▼ ▲ (see
  [TV mode](#tv-mode)).

  **Booking mode** (#179): on the TV, booking happens inside `TvLanding`,
  with no route change. In "Onde dormir", OK on a suite (or its "Reservar
  esta suíte" button, `TvSection action`) opens `TvBooking`
  (`landing-tv/TvBooking/`) on that suite; the arc, the section and the top
  bar leave. The stay lives in `useBookingState` (`_shared/booking/booking-hooks/`),
  the same hook as the suite page; the controls (`BookingStage`,
  `SuiteDrawers`, `BookingTab`, `DatePopover` …) live in `_shared/booking/`.
  - `TvBooking` marks `data-booking-tv` (for outside CSS) and
    `data-tv-booking`. It shows the suite page's `BookingStage` (the name
    centred on the screen, with the same inset as the panel on both sides) and `SuiteDrawers`,
    `TvBookingPanel` ("Sua reserva") on the left, and the `BookingTab` pill
    centred at the bottom, outside the panel. It enters with a fade and a
    light scale (0.98 → 1); with less motion it only appears.
  - `TvBookingPanel`: one row per choice for ▲ ▼: Suíte (the start,
    `data-tv-start`), Datas and Hóspedes (`GuestStepper`). Suíte opens
    `SuiteChooser` beside the panel. Datas opens `DatePopover` inside the
    panel, under the row, as an accordion (`grid-template-rows: 0fr → 1fr`).
    The calendar stays mounted until `transitionend`, or
    `CLOSE_FALLBACK_MS` (700 ms) when a TV browser does not animate it;
    closed, the accordion is `inert`. Only the grid is the dialog, so the
    remote still reaches the row. While it is open, the other rows are
    compact and the foot hides. With Grande or Maior text the rows scroll
    inside the panel, and the focused control scrolls into view
    (`scrollIntoView`, `block: "nearest"`). A row's `mousedown` does not take
    the focus: the calendar would close on blur and the click reopen it.
  - The panel foot says "Escolha as datas para ver o total." until the stay
    is valid. Then the `BookingTab` summary ("Sua estadia · N noites · H
    hóspedes", the next step or the refusal) goes there by portal
    (`infoSlot`), and the pill rises in the centre: 78rem × 13rem with the
    desktop proportions (a 10.4rem circle, 1.4rem gap). While the calendar
    is open the pill goes down (hidden, so the arrows skip it). While it is
    held, a vignette darkens the rest of the screen and the pill glows.
  - Back closes what is open first (a drawer, the list, the calendar:
    `bookingHasOpen`, which ignores a dialog inside `[inert]`); with nothing
    open it returns to "Onde dormir", on the booked suite. With a side
    panel open (`layer`), the keys belong to the panel.
  - The key hint follows: "◀ ▶ suítes · OK reservar · Voltar · início" in
    "Onde dormir", and "▲▼◀▶ mover · OK escolher · OK segurado: reservar ·
    Voltar · Onde dormir" in the booking mode.
  - `/acomodacoes` and the suite page have no TV version. On a TV (or with
    `#tv`) they render only `TvRedirect`, which leaves a request in memory
    (`lib/device/tv-booking-request.ts`, read once by `TvLanding`) and
    `router.replace`s to `/` (`/#tv` in the preview). The suite page asks for
    its suite (an unknown code opens the first one), the list for "Onde
    dormir".

  The server always renders the normal landing; the swap happens under the
  loading screen. See [TV mode](#tv-mode).
- **`/acomodacoes`:** the catalogue (#173), from the API
  (`GET /api/catalogo/tipos-acomodacao`) merged with `suite-details.ts`
  (`withDetails`). No price and no capacity here (they live on the suite page).
  - `SuiteFeature`: the big photo and the text of the chosen suite (kicker,
    name, summary, the `FactList` without "Hóspedes", and one outline pill
    "Ver a suíte" to `suitePage(code)`, whose arrow is still and nudges back
    and forth (1.6s × `--pace`) only on hover or keyboard focus: the registered `--reach`
    grows and shrinks, so it settles instead of snapping; still with reduced
    motion). A type without details shows only the API description
    (`featureText`). On phones the facts hide and the summary clamps to 4
    lines (both are on the suite page).
  - Photo and text switch in the same order: the old one leaves for
    `--swap-delay` (0.4s × `--pace`, set on the `SuiteFeature` root), and
    only then the new one enters. Never one entering while the other still
    leaves (Neto's call, 2026-12-06).
  - The text: one `SuiteText` per suite (`accommodations-layout/SuiteText/`,
    `memo`, so a switch re-renders only the two blocks whose `on` changes).
    Kicker, name, summary and the facts (`FactList vanish`) are
    `VanishText`; the summary splits by words (`split="words"`), the rest by
    letters, and the page sets `--vanish-hint: auto` (no GPU layer per
    piece). Each block transitions two registered numbers (`--swap-in`,
    `--swap-out`) that feed `--in`/`--out`: with Settings "Sumiço das
    letras" on, the pieces enter one by one and vanish as on the landing;
    off, the block fades whole (no movement). Entry 1.1s after the exit, all
    times `--pace`, so the Speed setting is visible here. Being transitions,
    a click mid-way only reverses. The texts sit stacked in one grid cell;
    only the active one shows (the others are `aria-hidden` and `inert`),
    and the stack keeps the height of the tallest text.
  - The photo: the new one is decoded first (`img.decode()`, with the same
    `srcSet` as the page). The layer below fades out over `--swap-delay`,
    then the new one fades in (0.7s) and settles from `scale(1.035)` (1.1s).
    One photo swap at a time: the layers live in a pure reducer
    (`SuiteFeature/photo-layers.ts`, tested); a target that arrives during a
    swap is only kept (`pending`, the last one wins) and enters when the
    current one settles (at most 2 layers). The photo shape follows Settings
    (square, arch, fragment); in fragment each layer is clipped by its own
    suite's `--shard` (`details.shard`, else `shardFor(index)`). The clip
    never animates: a `clip-path` transition plus the settling `scale` let
    slivers of the photo leak past the edge. The rail thumbnails follow the
    shape too; in fragment the active one has no outline and no background
    (a rectangle cut by the polygon left white strokes on the cut edges).
  - A switch locks the next one for 1.1s × the Speed setting (0 with
    reduced motion), so frantic clicks do not pile up switches
    (`AccommodationsMain`, `switchLock`). During the lock the rail arrows
    are `aria-disabled` (`SuiteRail busy`), so the pause is visible; a
    refused key press does not move the focus (the focus follows the active
    suite, not the key).
  - A visually hidden `role="status"` in `SuiteRail` says the new suite and
    its place ("Suíte Falésia com Piscina, 2 de 6") on each switch, not on
    load. The big photo of `SuiteFeature` has the caption as `alt` (only
    the top layer), like the suite page.
  - `SuiteRail`: "0N / 0T" with a progress line, round arrows ("Suíte
    anterior" / "Próxima suíte", `aria-disabled` at the ends, no wrap-around:
    `stepIndex`), and one photo button per type, with only its name (the
    counter already gives the position). The active one
    has `aria-current="true"`, its colour and an ink outline; the others are
    dimmed by a filter. ← / → move between them and take the focus along.
    Below 768px the rail scrolls sideways with snap, and the active photo is
    centred.
  - The chosen suite lives in the hash (`#villa-enseada`, `replaceState`, so
    Back leaves the page). On load and on `hashchange` it comes from
    `indexFromHash` (unknown or empty → the first). The header's
    "Acomodações" link on the suite page points to `/acomodacoes#<codigo>`,
    so going back lands on the same suite.
  - From 1100px the page is one screen: the photo and the text side by side,
    the rail below, above the Settings capsule. Its height is
    `min(100svh, 62% of the useful width + 20rem)`, centred, so on a 4K screen
    the photo does not turn into a portrait. With an aspect ratio of 2:1 or
    wider, the 3rd fact row hides. Below 1100px it scrolls: photo, text, rail.
  - On a TV (`data-tv`, also `#tv`) there is no TV version: the page renders
    only `TvRedirect`, and the TV landing opens "Onde dormir" (see TV
    landing, Booking mode).
  - The `h1` "Acomodações" is visually hidden; the suite name is the `h2`.
    Loading, empty and error (with "Tentar novamente") come from
    `CatalogStatus`. While loading, `AccommodationsSkeleton` holds the same
    boxes (photo, text, rail) in ink at 6% with a slow shine (still with
    less motion), and the status text stays for screen readers only, so the
    page never pops in at once.
- **`/acomodacoes/<codigo>`:** the suite page (#173, redone in #175),
  `[codigo]/page.tsx` (`await params`). One screen, no scroll, in two
  versions (a TV goes to the TV landing, see below):
  - `BookingMain` owns the state through `useBookingState`
    (`_shared/booking/booking-hooks/`, shared with the TV booking mode:
    suites, code, stay, photo; an unknown code opens the first suite). The
    catalogue comes from the root layout's `CatalogProvider` (`useCatalog`),
    the same answer as the header's steps, and its loading and error use
    `CatalogStatus` ("Carregando as acomodações…", "Tentar novamente"). It
    renders `BookingScreen` with one `BookingView`
    (`_shared/booking/booking-utils/booking-view.ts`:
    suite, suites, stay, photo, the handlers and the `tab` node). Switching
    version (rotating a phone, resizing) keeps the stay and the photo.
  - `BookingScreen` picks the version with `usePhoneHeader`
    (`lib/device/`): the phone below the `$header-desktop` cut
    (`PHONE_QUERY`, `(max-width: 879px)`), and also from 880 to 1023px
    with Grande or Maior text, where the header is already the phone one
    (`header-cut.ts` holds the numbers, a test checks them against
    `_breakpoints.scss`) →
    `BookingMobile`; else `BookingDesktop`. No flash: the suite renders
    only after the catalogue arrives, when the width is already known.
    Before that, `BookingSkeleton` draws the dark stage, the title band and
    the capsule (phone: the thumbnails and the stay bar); the status text
    stays for screen readers only. On a phone the skeleton already carries
    `data-booking-mobile`, so the header and the Settings capsule take their
    final shape before the data (they used to change when it arrived).
  - The three detail parts come from one source,
    `_shared/booking/booking-utils/suite-sections.tsx` (`suiteSections`:
    `title` and `hint` for the drawers, a shorter `tabLabel` for the phone
    tabs). The facts are `_shared/booking/SuiteFacts/`.
  - **Desktop** (`booking-layout/BookingDesktop/`): `BookingStage`,
    `SuiteDrawers` and `BookingCapsule`, as described below.
  - **Phone** (`booking-mobile/`, `BookingMobile` marks `data-booking-mobile`):
    one screen, the cover. The same `BookingStage`, then `SuiteThumbs` (one
    small whole photo per room to jump to; the shown one has
    `aria-current`; none with one photo) and `DetailsPanel`.
    - `DetailsPanel` is an APG disclosure: a glass "Detalhes" button in the
      arrows row (`aria-expanded`; the name never changes). The panel rises
      from it up to just below the title (measured), scrolls inside, and
      holds `SuiteDetailsTabs` plus Theme and Settings in its foot. Esc or a
      press outside closes, except inside an `aria-modal` dialog (Settings
      opens from here). Closed, it is `inert`.
    - `SuiteDetailsTabs`: the APG Tabs pattern, automatic activation, ← → /
      Home / End. A lit line slides to the new tab, the content crossfades,
      and the card's height animates (a `ResizeObserver` and an explicit
      height; `interpolate-size` does not animate an auto → auto swap).
    - Short screens (`max-height: 540px`): the panel sits beside the toggle
      and the thumbnails hide. Narrow fits use container queries in rem, so
      they follow the text size.
    - Outside CSS reads the marker with `body:has([data-booking-mobile])`:
      the Settings capsule hides (Theme and Settings live in the panel), and
      the header loses its pill and sits over the photo (see the `booking`
      header below). The `:has` sits outside the width mixins: inside them
      it compiled with a stray `:root` and never matched.
    - Glass panels (Detalhes, the stay sheet) rise with translate, scale and
      opacity, never a `clip-path` curtain: Chrome kept the `backdrop-filter`
      in the shape of the first clipped frame.
  - **TV**: no version of its own. On a TV (or with `#tv`) `BookingMain`
    renders only `TvRedirect` with the code, and the TV landing opens its
    booking mode on that suite (see TV landing, Booking mode).
  - `BookingStage`: the photo full screen, the name as a big centred `h1`
    (no kicker) and the arrows "‹ 1 / 2 ›" (they wrap around; the count is
    `aria-live`). The new photo sweeps in with the "luz na cal" over the old
    one, which stays below until the animation ends; a suite change does the
    same.
  - `SuiteDrawers`: three glass drawers top right ("A suíte" with the facts,
    "O que a suíte tem", "Percurso e regras" with `PanelContent`). Each is
    one box whose second grid row goes `0fr → 1fr` (`interpolate-size` for
    the width; `contain: inline-size` keeps the hidden body out of the
    closed width). One open at a time; Esc or a press outside closes; the
    closed body is `inert`. The long one scrolls inside. The text is laid
    out at the open width (`--open`) and anchored right, so the growing box
    only reveals it, without re-wrapping each frame; the scrollbar gutter
    is kept, and `hold-scroll` keeps `overflow-y: hidden` while it grows.
  - Glass over the photo: in the light theme the page raises
    `--color-glass` to 0.9 and `--glass-fill` (drawers, capsule, arrows,
    tab) from 82% to 94% (`BookingMain.module.scss`), so it reads white,
    not grey. The theme change here is the cascade (see Theme, below).
  - `BookingCapsule`: suite, one "Datas" field (`DatePopover`) and guests
    in `GuestStepper`. "Datas" shows `formatStayRange` (`booking-dates.ts`):
    "Escolher", then "9 jul → saída", then "9 jul → 12 jul 2027" (the year
    once when both dates share it). The nights are not repeated there: they
    live in the calendar foot and the tab. Its accessible name says the
    dates in full ("Datas: 9 jul 2027 a 12 jul 2027"). Every field is the same two-row grid (label | value);
    the dividers are a short `::before` in the middle of the `gap`. No price
    anywhere until the stay is valid. The menu (`SuiteChooser`) is a panel:
    names on the left in cascade, the pointed suite's photo on the right
    (`aria-hidden`), no price. Each option is described
    (`aria-describedby`) by the same facts line the preview shows. The capsule sits in a fixed dock; its anchor
    has the capsule's width, so the tab behind it follows that width
    without measuring.
  - `DatePopover` is one calendar for both dates. It always opens at the
    check-in, and a line at the top says which end is next ("Escolha a
    chegada" / "Escolha a saída"). The capsule, the phone sheet and the TV
    panel switch `field` from `checkIn` to `checkOut` without a `key`, so
    after the check-in it stays open on the same month. It closes only when
    the picked day became the check-out (`nextDateStep` in
    `booking-state.ts`), and the focus returns to "Datas". On the check-out,
    the pointed day (mouse, else keyboard focus) previews the range when it
    is a valid check-out: the end is a ring (`--color-ink`) and the foot
    shows the previewed nights. A pick moves the Tab stop to that day. In
    the TV panel (`[data-booking-tv]`) it has no card of its own, larger
    days, and the range ends in ink with paper text (the dark theme's CTA
    colour vanished on the dark glass).
    Days inside the stay carry a short line under the number (not only the
    tint) and ", na estadia" in their label. A mouse down inside the
    calendar that is not on a day keeps the focus inside (and focuses the
    button by hand): Safari and Firefox on macOS do not focus a clicked
    button, and the month arrows used to close it.  - On phones (`below-header-desktop`, CSS only) the capsule is a bar:
    "Sua estadia" (the name is already the page title) with "Escolha as
    datas" or the nights and total, and "Ajustar". "Ajustar" opens the
    sheet: the whole `.layer` is the modal dialog (`useModalFocus`, with
    the `tab` above the fields inside it, so the Tab trap reaches "Segure
    para reservar"). It is a glass panel that rises from the bar's place,
    up to the header at most; the bar and the cover controls fade while it
    is open; below 540px tall the fields sit in one row. An open chooser or
    calendar scrolls into view (`scrollIntoView`, `block: "nearest"`). In
    the sheet `SuiteChooser` turns into two columns of cards (photo through
    `photoThumb` + name, outline on the current one, "Atual" hidden); the
    `<img>` is `loading="lazy"` and `display: none` on desktop, so it never
    downloads there.
  - Limits (`booking-state.ts`): check-in up to `MAX_ADVANCE_DAYS` (365)
    ahead, at most `MAX_NIGHTS` (30); `dayDisabled` greys those days and
    `canBook` is the one rule for "can book". The API checks again.
  - `BookingTab` rises from behind the capsule only when `canBook`; else it
    is hidden and `inert`. Left: "Sua estadia · N noites · H hóspedes";
    right: `HoldButton`, "Segure para reservar" with the total. Holding
    (pointer, Enter or Space) for `HOLD_MS.book` (1.2 s) fills it and sends
    `createBooking` (`POST /api/reservas`); releasing earlier empties it in
    `RELEASE_MS`, and a quick tap nudges the circle. The states live in the
    pure `_shared/hold/hold-machine.ts` (idle → holding → sending → done |
    failed), the one machine of every hold pill. 201:
    green (`--color-success-fill`), "Reserva solicitada · Ver em Minhas
    reservas ›", and the pill itself becomes the way there (`onDone`,
    `router.push`; `#tv` kept in the TV preview). It stays the same
    `<button>`, so the focus does not jump. Only a new press counts: the
    finger or key still down from the hold (its release click, `repeat`)
    opens nothing. The summary beside it stays "Sua estadia"; a visually
    hidden "Reserva solicitada." in its live region tells screen readers.
    The `alive` effect sets the flag on mount too, so React's StrictMode
    double mount in `next dev` does not drop the 201. 409 or an error: red (`--color-error-fill`), shake
    and `navigator.vibrate`; the pill goes back to rest after `FAILED_MS`
    (2.6 s), but the reason stays in the summary until the guest presses
    again or changes the stay. While the request is out, `BookingTab` pins
    that pill (`pinned`): changing the dates or guests (or clearing them)
    does not re-create it, so the 201 reaches it and the tab stays up; a
    success for a stay the guest already changed stays green (on the old
    summary) until the next change. A 401
    returns to rest and opens Entrar. Signed out, the first press opens
    Entrar (no hold). The pill state is reborn per stay (`key`), so a new
    date after a success can book again. On the TV the pill speaks of the
    remote: "Segure OK para reservar", or "Entrar para reservar" when
    nobody is signed in (OK then opens Entrar). Who cannot hold (screen
    reader, voice control, switch access) sends a bare click with no
    pointer or key press before it: the first such click turns the pill to
    "Confirme · Toque de novo" (name "Confirme. Toque de novo para
    reservar", starting with the visible text for voice control, a
    `role="status"` says it), and a second one within `CONFIRM_MS` (5 s)
    sends as if the pill filled; otherwise it returns to rest
    (`_shared/hold/useConfirmClick.ts`, shared with `DangerHoldButton`).
    The click that ends a real hold or tap (600 ms after our press or
    release) never counts. In `done`, a bare click also opens Minhas
    reservas. With `infoSlot` (the TV),
    the summary goes to that node by portal, only while the tab is up.
  - The dates start empty, and the dates and guests survive a suite change.
    A code that does not exist opens the first suite of the catalogue
    (`resolveSuite`). The address is `suitePage(code)` in `lib/pages.ts`,
    the one place that builds it. Settings here show the pointer,
    "Acessibilidade" and, outside production, "Tela" (`settings-routes.ts`).
    Both pages mark their `<main>` with `data-one-screen`, which drops the
    scrollbar gutter (`_reset.scss`).
  - Not done yet: large screens beyond the 1.5x zoom.
- **`/minhas-reservas`:** the signed-in guest's bookings (#154), from
  `GET /api/reservas` (`endpoints/bookings.ts`, `hooks/useBookings.ts`),
  plus the next stay from `GET /api/reservas/proxima`
  (`useNextBooking(true, version)`).
  - Layout (`MyBookingsMain`):
    - desktop: the next stay as a large cover (`NextStayCover` around a
      `BookingTicket` with `cover`), with "A pagar" in a column beside it;
      then the groups "Próximas" and "Já passaram" (`BookingGroup`, an h2
      and a grid of tickets; an empty group renders nothing), and the
      "Canceladas" list at the end, always open (`CancelledList`, one grey
      line per booking);
    - phone and tablet: every booking is a ticket (the cover too), and the
      cancelled ones fold into a "N canceladas" button (APG disclosure,
      animated);
    - TV (`useTvMode`): a table of postcards (`MyBookingsTv`, `TvPostcard`),
      the follow-up of the empty postcard. ◀ ▶ walk the page order; the
      cancelled ones are a grey pile outside the arrows. There is no
      "Carregar mais": the page asks for the next pages by itself. "Voltar"
      with nothing open goes to the landing (`goToLanding`, keeping `#tv`
      through `tvHomeHref`).
  - `groupBookings(list, nextId, today)` (`my-bookings-utils.ts`, pure and
    tested) splits the loaded pages into `toPay`, `upcoming`, `past` and
    `cancelled`. The cover's booking leaves every group, so it never shows
    twice. A stay has passed only when its check-out is before today
    (`todayInAthens()`). The dates come as `AAAA-MM-DD`; they are compared
    as text and written without `Date`, so no timezone moves the day.
  - Each ticket shows the photo and name, the status, check-in and
    check-out in large type with the nights, and a stub with guests, total
    and cancel. The count ("Em 11 dias") only shows on a `CONFIRMADA` that
    has not started. The ticket's shape follows container queries in `em`
    (a `rem` inside a container query is the browser's 16px, not the
    page's 10px). The stub is a container too: the cancel pill measures it
    (`--hold-w: min(32rem, 100cqi)`, 44rem and taller on wide screens).
  - The cover (`cover`) has no "Confirmada" chip and no count ("Hoje",
    "Em 11 dias"): the photo stays clean. A `PENDENTE` cover keeps
    "Aguardando pagamento" and the total, because they ask for an action.
    On the desktop cover the text sits on a scrim darker at the bottom and
    on the left (the same in both themes, the text is light in both), with
    a soft text shadow and the small texts one step bigger. Errors and the
    pill's rest tone use the dark theme's red (`#f08a80`) there: the light
    theme's dark red disappeared on the photo.
  - Pages of 10 by cursor: "Carregar mais" appends the next one. Signed out,
    it offers "Entrar" (the panel); after sign-in the list loads without a
    reload, and a late answer from another account is dropped. Loading,
    empty and error states.
  - Another device may cancel or pay meanwhile, and the server is the
    source of truth (it refuses paying a booking that is no longer
    `PENDENTE`). So when the tab comes back (`visibilitychange`) or the
    window gets the focus (two windows side by side are both visible),
    `hooks/useRefreshOnReturn.ts` asks again, at most once per 2 s
    (`MIN_GAP_MS`): `useBookings` reloads quietly, the tickets stay until
    the answer, with as many bookings as were on screen when more pages
    were loaded (`fetchBookings(null, n)`, up to `BOOKINGS_MAX_PAGE_SIZE`);
    `useNextBooking` asks `/proxima` again. A 404/409 on cancel uses the
    same quiet reload. While "Carregar mais" is on its way the reload waits
    for it (cutting it left the button stuck on "Carregando…"), and a
    cancel that crossed a reload reloads once more after it (the reload's
    answer may predate the cancel). `generation` drops stale answers;
    `account` changes only with the account, so a late cancel never
    touches another account's list.
  - Cancel (`useCancelFlow`, one per ticket or postcard): holding is the
    confirmation. `PENDENTE` and `CONFIRMADA` bookings that have not
    started show the destructive hold pill (`_shared/hold/DangerHoldButton`,
    the same one as deleting the account, with `CANCEL_LABELS`): "Sem volta
    · Segure para cancelar" ("Segure OK para cancelar" on TV), 2 s, Enter
    or Space as the keyboard way, "Soltar antes não cancela." Its name
    carries the suite and dates (`context`). A `cancelBooking` that throws
    counts as a refusal ("Não foi possível cancelar a reserva. Tente de
    novo."), so the pill never stays on "Cancelando…". Under it, a line says what
    happens (`cancelNote`): `CONFIRMADA` "Cancelando até <17 de dezembro>,
    às 15h, o valor total é reembolsado."; `PENDENTE` "Ainda não foi paga:
    não há valor a reembolsar." This refund wording depends on the back-end
    change that refunds up to 72 hours being deployed before a release.
  - The deadline (`cancel-deadline.ts`, pure and tested) mirrors the API
    (`reservas/domain.py`): 15:00 Europe/Athens on the check-in day minus
    `CANCEL_HOURS` (72) real hours, so near a DST change it falls at 14h
    or 16h in Athens. It applies only to `CONFIRMADA`, and like the API it
    is passed only when now > deadline. Past it, the pill is not offered:
    "O prazo para cancelar terminou em <6 de dezembro>, às 15h." stands in
    its place. The API still decides: a 409 that comes anyway (the deadline
    passed with the page open) shows its detail as an alert, the pill reads
    "Não cancelada · Veja o aviso" and goes back to rest after 2.6 s
    (`FAILED_MS`). A 200 replaces the booking in the list
    (it moves to the cancelled ones; a cover from a page not loaded yet is
    added), while 404/409 show the API detail and ask `/proxima` again.
    After a cancel, the status line says "Reserva cancelada: <nome>." and
    takes the focus (not on the TV, where the next postcard takes it). That
    line and the version belong to the account that cancelled
    (`PageNotes`): another account never sees them. When
    the cover is cancelled it closes at once (`liveNext`), and the version
    bump asks `/proxima` again, so the new next stay opens (grid rows
    0fr → 1fr, `transitionend` or 700 ms; less motion: it just appears).
  - The empty state (`BookingsEmpty`) is one centred column with the
    title, "Você ainda não tem reservas.", links to `/acomodacoes` and `/`,
    and a postcard not yet sent (photo front, blank back with an empty
    stamp box, no postmark, because there is no stay yet). The postcard is
    `aria-hidden`; its sizes are fractions of its own width (`cqw`, the
    front and the back each with its own scale). From tablet up, the empty
    page fits one screen: the postcard sits, absolute, in a stage that
    takes the height left (`flex: 1`; `cqh` gave 0 there, because that
    height comes from a flex inside a flex), and the gaps follow `svh`.
    Below a 22rem stage, and on phones (both faces stacked), the page
    scrolls. "Conhecer o hotel" goes to `/` behind the section curtain
    (`goToLanding`, see Section navigation).
  - PIX (#170, `usePixFlow` per ticket or postcard, `PixPanel`): a
    `PENDENTE` booking whose check-in is today or later
    (`todayInAthens()`) offers "Pagar com PIX" beside Cancelar. It asks
    `POST /api/reservas/{id}/pix` (`endpoints/payments.ts`,
    `requestPixPayment`) and opens a panel under the ticket (APG
    disclosure; grid rows 0fr → 1fr, visibility hidden only at the end of
    the closing; less motion: it just appears). The panel has the QR code
    (an SVG data URL from the API, on a light plate in both themes, so a
    phone can read it), "Leia o QR code com o celular para confirmar o
    pagamento.", "Já paguei" and the link itself ("Abrir o link do
    pagamento", new tab, with a visually hidden "(abre em outra aba)"). The ticket already shows the total twice, so
    the panel does not repeat it (`withTotal={false}`); the TV back face,
    which hides the details, shows it. `PixPanel` takes its parent's full
    width (no `container-type`: inside the TV back's centred flex, an
    inline-size container shrank to nothing and the text went one word
    per line). The token lasts 30 min; while it is
    valid (with 60 s of margin, `REUSE_MARGIN_MS`) closing and opening
    again reuses it instead of asking for another. "Já paguei" asks the
    list again (`useBookings().checkStatus(id)`, a quiet reload with the
    same size as on screen): `CONFIRMADA` closes the panel and the status
    line says "Pagamento confirmado: <nome>."; still `PENDENTE` says
    "Ainda não recebemos o pagamento. Confirme pelo link e tente de
    novo."; an error says "Não foi possível conferir o pagamento agora.
    Tente de novo.". On a TV the postcard flips to a back face with the
    QR (no link, nobody clicks on a TV) and "Já paguei" sits in the
    postcard's actions; Back closes the PIX before the flip.
  - Not indexed (`robots: { index: false }`).
- **`/dados-da-conta`:** the account data (#214), prototype option A
  ("canhotos"). Not indexed (`robots: { index: false }`).
  - Left, a sticky intro: the title, one line on what the name and the
    e-mail are for, `GuestAvatar` and "Hóspede desde <mês> de <ano>"
    (`guestSince`, from `criado_em` in `Europe/Athens`; the line hides when
    the date does not parse). Right, a list of cards (`DataCard`): "01 ·
    Nome", "02 · E-mail", "03 · Senha" and, last and set apart, "04 ·
    Excluir conta" (#216). Each shows the label, the value (the name; the
    e-mail; dots for the password, which the API never returns; "Encerrar a
    conta e o acesso a ela.") and "Alterar" ("Excluir" on 04: `DataCard`
    `action`); open, the button's accessible name is just "Fechar". One
    card open at a time (`AccountDataMain` owns `open`).
  - The disclosure animates like the site's other drawers: the body grows
    from `grid-template-rows: 0fr` to `1fr` (with `data-expanded` one frame
    after opening) and the value collapses the same way; `visibility` turns
    hidden only at the end (a delayed transition). The form is in the page
    while open (it mounts in the render that opens, so its focus finds the
    field) and while closing (`lingering`), then leaves on the body's
    `transitionend`, or after the CSS transition time + 150 ms. While
    closing the body is `inert` and `aria-hidden`. Each click that opens
    gets a fresh form (`round` key), so closing (Fechar, Cancelar, Esc)
    drops what was not saved, even when reopened mid-close; focus returns
    to "Alterar". Reduced motion has no transition: open and close are
    instant. No `setState` during render here: React lost such an update
    when a no-op one (the repeated `transitionend`) was queued, and the
    open card came back empty.
  - Widths follow the card, not the window: `DataCard` is a container
    (`container-type: inline-size`, in rem, so it follows the text size).
    The body's indent under the value exists only from a 82rem card, and
    the two password fields stack at ≤62rem, so Grande and Maior keep a
    comfortable typing width from 768 to 1440. The clip around the body
    leaves room for the focus ring (px, never less than the ring).
  - Large monitors (`wide-not-tv`, ≥2560 and not TV): the whole main grows
    with `zoom: 1.5`, and the fields, buttons, labels and errors use the
    desktop sizes there (the mixins' own wide growth is undone), so 2560
    and 3840 keep the desktop proportions.
  - Nome (`NameCard`): one field in the title font, 3-125 characters after
    trim (`signUpFieldError("name")` from `account-rules.ts`), checked on
    blur once changed. An unchanged name just closes. Saving calls
    `useAuth().changeName` (`PATCH /api/auth/me`), which puts the returned
    user in the context, so the header and the panel update without `/me`.
  - Senha (`PasswordCard`): Senha atual and Nova senha, both with a
    visible mono label and "Mostrar". `PasswordRules` lists the rules live
    from `passwordChecks()` (the same parts as `checkPassword`), with the
    full `PASSWORD_RULE` as the hidden `aria-describedby`. The rules wrap
    whole (flex-wrap, each at its text width; `text-wrap: balance` only
    when one rule alone does not fit), so no token is left alone on a line.
    The save button is `FeedbackButton` with `blocked` (`aria-disabled`,
    still focusable) until the new password is valid; a click then shows
    what is missing. Blocked, only its background and text fade
    (`color-mix`, not `opacity`), so its focus ring stays as strong as any
    other. An empty new password says "Informe a nova senha."
    (this page only; sign-up keeps "Crie uma senha.").
    `POST /api/auth/change-password`: 204 closes with "Senha trocada. A
    sua sessão continua neste aparelho."; 403 marks Senha atual ("Senha
    atual incorreta.") and selects it; a 401 that the refresh cannot fix
    says "Sua sessão terminou. Entre de novo para salvar.". The note "O
    link de recuperação que estiver aberto deixa de valer." sits under the
    form.
  - E-mail (`EmailCard`, #215): Novo e-mail (`type="email"`, empty on
    open) and Senha atual ("Mostrar"), side by side like the password
    fields. Checked before sending: empty says "Informe o novo e-mail.",
    the format uses `checkEmail`, and the current address (trimmed, any
    case) says "Esse já é o seu e-mail." (the API would answer 204 and
    send nothing). "Enviar o link" (busy "Enviando…", `busyLabel` of
    `CardActions`) sends `POST /api/auth/change-email`
    (`requestEmailChange`): nothing changes in the account yet. 204 closes
    with "Se <novo> puder ser usado, o link chega lá e vale por 30
    minutos. Até lá, o e-mail atual continua valendo." (the API also
    answers 204 for an address of another account, without a link, so the
    sentence does not promise it); 403 marks Senha atual; 401 is the ended
    session, as in Senha. The note "Vamos mandar um link para o novo
    endereço. Até você abrir esse link, o e-mail atual continua sendo o seu
    acesso." sits under the form.
  - Excluir conta (`DeleteCard`, #216): `DataCard` with `tone="danger"`
    (2.4rem above it, the border, label and toggle in `--color-error`; no
    wood). Open: three facts in this order ("Você perde o acesso e sai de
    todos os aparelhos.", "Apagamos a senha, a foto, a capa, a frase e os
    Ajustes.", "O hotel mantém seu nome, e-mail e o histórico das suas
    reservas."), then, when the first page of `useBookings` has PENDENTE
    bookings, "Você tem N reservas não pagas; elas serão canceladas."
    (`pendingNotice`), Senha atual ("Mostrar") and the hold pill.
    - The pill is `_shared/hold/DangerHoldButton` (shared with cancelling
      a booking; `delete-hold.ts` keeps only `DELETE_LABELS`,
      `FAREWELL_MS` and `pendingNotice`). It is a clone of the booking
      `HoldButton` (that one is untouched), in the error colour: outline
      and text at rest, the `--color-error-fill` layer grows from the
      circle. "Sem volta · Segure para excluir" ("Segure OK para excluir"
      on TV); 2 s (`HOLD_MS.danger` in `_shared/hold/hold-machine.ts`,
      the same machine and table as the booking pill). Pointer, Enter or Space hold; releasing
      early goes back. A bare click (screen reader, voice, switch) asks
      for confirmation ("Toque de novo", `data-confirm`, announced; the
      name "Sem volta. Toque de novo para {verb}" starts with the visible
      text) and a
      second one within 5 s acts (`useConfirmClick`, as in `HoldButton`).
      The small line is never under 1.3rem. The gesture is the
      `aria-describedby` hint; a
      `role="status"` says "Segurando… Solte para desistir.", "Excluindo a
      conta…", "Conta excluída.". The label shrinks with the pill
      (`min(2.3rem, …)`), so it fits at 360px. Its sizes, letters and ring
      follow `--hold-w`, `--hold-h`, `--hold-c` (and `--hold-tv-*` on TV),
      and the rest tone `--hold-tone`, set by whoever uses it.
    - While the password is empty, a grey line under the field says
      "Informe a senha para continuar." and the pill reads it
      (`aria-describedby`), before any gesture; it leaves when the
      password is typed or the field error shows. An empty password says
      "Informe a senha atual." and focuses the field (no request).
      Sending locks the card (no closing). A send that throws counts as
      a refusal ("Não foi possível excluir a conta agora…"), so the pill
      never stays on "Excluindo…" and the card unlocks.
      `POST /api/conta/excluir` with `{ senha_atual }` (`deleteAccount`):
      204 shows "Até logo · Conta excluída", then after 1.4 s
      `router.replace` to `/` (keeps `#tv`) and `useAuth().forgetSession()`
      (drops the guest and the session hint without calling logout; the
      API already ended the session). 403 marks Senha atual and selects
      it; 409 shows the API `detail` as it came plus "Ir para Minhas
      reservas"; 401 says "Sua sessão terminou. Entre de novo para excluir
      a conta."; anything else "Não foi possível excluir a conta agora.
      Tente de novo.". The pill shows "Não excluída · Veja o aviso" for
      2.6 s, then rests.
  - Feedback: field errors and form errors are `role="alert"`; the
    "salvo" line is a `role="status"` in the card head and stays after it
    closes. One submit at a time (`FeedbackButton` busy, Cancelar
    `aria-disabled`).
  - Signed out: "Entre para ver e alterar os seus dados." and "Entrar"
    (opens the Account panel on Entrar); while the session loads, a status
    line.
  - TV (`useCardKeys`, keydown in the capture phase on `window`, off while
    a side panel is open): ▲ ▼ move between the cards' "Alterar", or between
    the open card's fields, links and buttons (on 04: the field, "Ir para
    Minhas reservas" after a 409, and the pill, centred, held with OK); OK
    opens; Back (`isBackKey`) closes
    without saving, and with every card closed goes to `/` (`tvHomeHref`,
    keeps `#tv`). ▲ on the first "Alterar" (all closed) goes up to the bar:
    the header (`data-site-header` on `SiteHeaderLayout`) and the settings
    capsule, landing on the current tab (`aria-current="page"`); there ◀ ▶
    walk the controls with a box (tabs, Reservar, the account, Tema,
    Ajustes), OK uses them, and ▼ or Back come down to the first card.
    While a card is open the others are `hidden`. No
    "Mostrar" and no "Cancelar" on TV, and "Alterar" has no subject text.
    One hint line at the bottom (`TV_HINTS`, hidden on the first key by
    `useIdleHint`, back after 6 s).
  - Phone: label, value and "Alterar" stack; touch targets are 44px. Open,
    the space above the label row and below it (to the dashed line) is
    the same (about 28px at 360).
- **`/pix`:** the page the PIX link opens (#170), usually on the phone that
  read the QR code. The token comes in the query (`?token=…`; `page.tsx`
  reads the `searchParams` Promise of Next 15, and the first value wins
  when it repeats). No sign-in: the token is the credential, and whoever
  pays may be on another device. On load `PixMain` removes `token` from
  the address bar (`history.replaceState`, keeping the other parameters,
  the hash and the state), like `/confirmar-email`. Before that it saves
  the token in `sessionStorage` (`aegir:pix-token`, this tab only, gone
  when the tab closes), so a reload, a reopened tab or Back (all reach
  `/pix` without `?token=`, and `page.tsx` passes `""`) can still pay.
  With an empty prop the first render is a neutral `checking` step (the
  same on server and client, no hydration mismatch), then the effect
  picks the saved token or "Link de pagamento inválido." without moving
  the focus. A new link in the same tab replaces the saved token. If the
  browser blocks storage, nothing is saved and a reload shows the link as
  invalid. Every route sends `Referrer-Policy: same-origin` (`headers()` in
  `next.config.ts`), so the link never leaks to another site in the
  `Referer`. Nothing happens on load: "Confirmar
  pagamento" sends `POST /api/pagamentos/pix/confirmar`
  (`confirmPixPayment`), so a chat app's link preview never pays by
  mistake. A 200 shows "Pagamento confirmado.", the suite, the dates and
  the total, and "Ver minhas reservas". A missing token or a 404 says "Link
  de pagamento inválido."; a 409 shows the API detail; both without a
  button, because it would do nothing. A network error keeps the button
  to try again. The focus moves to the new sentence. The same card as
  `/redefinir-senha` (`PixMain`; the three link pages pin the card near
  the top, not centred, so it grows downward instead of jumping up when
  its content changes), larger on wide screens and the TV
  (84rem, title 7.2rem); the header is only the brand, and
  Ajustes has the pointer and the accessibility. Not indexed. The old
  `/pagamentos` placeholder (and its "Pagamentos" tab) is gone: paying
  happens in `/minhas-reservas`.
- **`/confirmar-email`:** the page the e-mail change link opens (#215),
  `/confirmar-email#token=…`. No sign-in: the token is the credential, and
  the link may open on another device. The token comes in the fragment
  (never sent to a server); `ConfirmEmailMain` reads it once
  (`useLinkToken` from `lib/`, shared with `/redefinir-senha`, with a
  Strict Mode guard) and removes it from the address bar. The token is
  kept in `sessionStorage` (`aegir:email-token`, this tab only) until it
  works or the API refuses it, so a reload still confirms. Nothing happens on load:
  "Confirmar o e-mail" sends `POST /api/auth/confirm-email`
  (`confirmEmailChange`). 204: "E-mail alterado.", "Daqui em diante, entre
  com o e-mail novo." and "Ver dados da conta"; it also calls
  `useAuth().syncSession()` (below), so a signed-in device shows the new
  e-mail. 400: "Este link não vale mais: ele vence em 30 minutos e só
  funciona uma vez." with the way to ask again; 409: the API detail ("E-mail
  já cadastrado.") and the way to pick another; a missing token: "Link
  incompleto…" without calling the API. These three have no button (it
  would do nothing), only "Ir para Dados da conta". A network error keeps
  the button. Focus moves to the new sentence. The same card as `/pix`
  (`ConfirmEmailMain.module.scss`), the header is only the brand, Ajustes
  has the pointer and the accessibility. Not indexed.
- **`/redefinir-senha`:** the password reset (#60). The e-mail link brings the
  token in the fragment (`#token=…`); the page reads it (`useLinkToken`,
  kept in `sessionStorage` as `aegir:reset-token` until it works or the
  API refuses it, so a reload keeps the form) and sends the new password to
  `POST /api/auth/reset-password`. Its metadata says "Redefinir senha" and
  is not indexed.
- **404 and errors:** `app/not-found.tsx` ("Voltar ao início", a
  `CurtainLink` to `/`) and `app/error.tsx` ("Tentar de novo" calls
  `reset()`, plus a plain link to `/`) draw the `_shared/status-page/StatusPage`
  card (`main#conteudo`, the first action solid, the others outline). Both
  are not indexed.
- **`/ambientes-3d`:** switched off. The folders exist but there is **no
  `page.tsx`**, so Next answers 404. Re-add `page.tsx` when the 3D scenes exist.
- **No 3D hints anywhere** (no "Ver em 3D" badge, no "em breve"): photos are plain
  `PhotoFragment`s. Add a way into the 3D only when the 3D route really exists.
- **Loading screen (`_shared/overlays/SiteLoader/`):** "Fatias · lugares".
  - Eight place photos slide in as slices and turn into the aerial photo, which
    then flies into the hero.
  - Only `(landing)/page.tsx` renders it (and the 3D route will, later). It never
    appears on `/pix`, `/redefinir-senha` or `/confirmar-email`.
  - It shows on **every visit and every reload (F5)**. Nothing is kept in
    `sessionStorage`.
  - While it covers the page, everything behind it is `inert`
    (`loader-inert.ts`: its siblings and its parents' siblings up to
    `<body>`, the header included), so Tab cannot reach what nobody sees.
    `finish` (also on `HARD_STOP_MS`) and the unmount remove only what it
    marked. A `MutationObserver` drops from that list any element whose
    `inert` someone else wrote meanwhile (React's `inert` prop), so the
    release never erases what React wants. Portals opened later are not
    covered.
  - When it finishes, it sets `html[data-site-loader="done"]` (`LOADER_DONE` in
    `site-loader-script.ts`). `ScrollCue` waits for that mark. On an internal
    navigation back to `/`, without a reload, the loader does not show again.
    A trip to `/` through `goToLanding` (`section-nav.ts`) sets that mark
    before the route changes, so the section curtain stands in for the
    loader even when the visit began on another page.
  - It ends on real signals, with weights: fonts; hero photo decoded; Opening
    `[data-ready]` (or `data-tv-landing` on the TV); the page `load` event; the
    accommodation catalogue (`[data-catalog="ready"]`, set by `LandingMain` and
    `TvLanding` when the fetch ends, with data or an error).
    - Suites and Compare depend on that catalogue, and their scroll scenes
      only exist after it. `useHashScroll(ready)` also waits for it before
      jumping to `/#anchor`.
    - Suites, Compare, Opening and Island call `ScrollTrigger.sort()`
      before `refresh()`, so the triggers are measured in page order: the
      Island changes its own height in its `onRefreshInit`, and everything
      below it must be measured after that. The footer trigger has
      `refreshPriority: -100`, so it is always measured last.
  - It lasts 1.8 s minimum, on purpose, even on a fast network. On a slow one
    it follows the real load; 8 s (`MAX_SECONDS`) is only a safety cap for a
    stuck network.
  - Under reduced motion it only fades.
  - While the script runs it, `<html>` has `data-site-loader="running"`
    (`LOADER_RUNNING`). If no script takes over, CSS hides it after 10 s; a
    script that arrives after that ends it silently (no scroll lock). Any error
    on the way also ends it, so the page is never stuck behind it. Under
    `<noscript>`, the `loaderNoScript` style in `layout.tsx` hides it at once.
  - There is **no `loading.tsx`**: a Suspense fallback never leaves without
    JavaScript.
- **Empty placeholders kept on purpose (future work):**
  - `_shared/lib/api/core/types.ts` and
    `_shared/lib/api/endpoints/chat.ts`;
  - `account-utils/social-items.ts`;
  - the `ambientes-3d` components and SCSS;
  - the `page.module.scss` file of `redefinir-senha`.

**Installed:** `next 15.5`, `react`/`react-dom` 19, `sass`, `typescript` 5,
`@types/*`, `gsap 3` + `@gsap/react 2` (ScrollTrigger, `useGSAP`), `lenis 1`,
`openapi-fetch 0.17` (the API client).
Dev only: `openapi-typescript 7` (generates the API types), `vitest 5`, `jsdom`,
`@testing-library/react` + `@testing-library/dom`.
`pnpm-workspace.yaml` overrides the `postcss` under `next` (`^8.5.23`; Next
15.5.29 pins one with 4 advisories). The CSS output is the same, because Next
compiles CSS with its own bundled pipeline. Remove it when Next brings that
postcss itself.

**Not installed (ask first):** ESLint, Prettier, Stylelint, three /
react-three-fiber / drei, and the component-test extras (`@vitejs/plugin-react`,
`@testing-library/jest-dom`, `@testing-library/user-event`).

**Scripts:** `dev`, `build`, `start`, `typecheck` (`tsc --noEmit`), `test`
(`vitest run`, exits), `test:watch` (`vitest`) and `api:types` (regenerates
`schema.d.ts`, see [API client](#api-client-_sharedlibapi)). There is no `lint` or
`format:check` script. Never add a `test:ui` (`@vitest/ui` is not installed).

## Tests (Vitest)

- Config: `vitest.config.mts`. The `@` alias repeats the `tsconfig.json` paths
  (the Vite side does not read the tsconfig). `css: false`, so
  `*.module.scss` imports are not compiled. `unstubGlobals: true` undoes every
  `vi.stubGlobal` after each test. The watcher polls, because the Docker bind
  mount sends no file events.
- Each test sits next to the file it tests: `foo.ts` + `foo.test.ts`. Inside
  `app/` a `*.test.ts` never becomes a route. The one exception is
  `app/head-scripts.test.ts`: it checks that every inline `<head>` script
  `layout.tsx` writes (Settings, photo weight, TV, loader photos) uses only
  old JavaScript, which an old TV browser still runs. It covers four modules
  at once, so it lives beside `layout.tsx`, not beside one of them.
- The default environment is `node`. A test that needs the DOM starts with
  `// @vitest-environment jsdom`.
- Import `describe` / `it` / `expect` / `vi` from `"vitest"` (no globals), so
  `pnpm typecheck` and `next build`, which also type-check the tests, stay clean.
- Fake the browser inside each test (`vi.stubGlobal("navigator", …)`,
  `vi.stubGlobal("matchMedia", …)`, `vi.stubGlobal("innerWidth", …)`), never
  in a global setup file and never by assigning `window.x =` or
  `Object.defineProperty(window, …)`: the stub is undone after each test,
  so the order of the tests never matters. jsdom has no `matchMedia`, and the
  tests must say what they depend on. A module that reads `matchMedia` on
  import (GSAP) gets the stub inside `vi.hoisted` too. A method jsdom does
  not have (`scrollIntoView`, `setPointerCapture`) cannot be spied on: the
  test sets it on `Element.prototype` and an `afterEach` deletes it.
- A presence check is the query itself: `screen.getByText("…")` already fails
  when nothing matches, so it is not wrapped in `expect(…).toBeTruthy()`. An
  element that may be missing is `expect(screen.queryBy…(…)).toBeNull()` or
  `.not.toBeNull()`.
- Hooks are tested with `renderHook` from `@testing-library/react`. Call
  `cleanup()` in an `afterEach`, because without globals it is not automatic.
- Modules with state of their own (`section-nav.ts`, `scroll-frame.ts`, the
  `device/pointer-kind.ts` store and the hooks that read it) are imported
  fresh in each test (`vi.resetModules()` + `import()`).
- Hooks built on `useSyncExternalStore` also get a `renderHook(…, { hydrate:
  true })` test: the first value is the server one, and `console.error` is
  never called (it catches React errors such as an unstable snapshot; the
  hook renders no HTML, so there is no markup mismatch to warn about).
- Never wait on a real timer (`waitFor(…, { timeout: 3000 })` over
  `successDelay`, a hold, a lock): switch to `vi.useFakeTimers` (only the
  timers the code uses, e.g. `toFake: ["setTimeout", "clearTimeout"]`) and
  advance with `await act(async () => { await vi.advanceTimersByTimeAsync(ms) })`.
  Fake timers make `waitFor` hang, so assert directly after advancing. A test
  whose dates must stay inside the booking window fixes the clock
  (`toFake: ["Date"]` + `vi.setSystemTime`) for the whole file.
- Not unit-tested (check them in the browser): GSAP timelines, ScrollTrigger,
  the SiteLoader flight, the TV coverflow and anything that needs real layout.
  jsdom returns zero-sized boxes, so such tests would pass falsely.

## Layout (`app/`)

Folders starting with `_` are **private** (never routes). `(name)` is a **route
group** (not in the URL). **Only folders that become a URL segment are
Portuguese** (lowercase, hyphens, no accents). Everything else is **English**:
component folders (`PascalCase`, each with `Name.tsx` + `Name.module.scss`), files,
functions, props, SCSS classes, and route groups such as `(landing)`.

```
layout.tsx                    root layout: fonts (next/font), <html lang="pt-BR" translate="no"> plus
                              <meta name="google" content="notranslate"> (a phone translator rewrote the
                              text before hydration and the page crashed), color-scheme "light dark"
                              (both themes exist, so forced dark modes stay off), three inline
                              <head> scripts (theme + settings, with the photo-weight
                              script riding along + TV marker), a <noscript> style that hides
                              the loader, every provider, global SCSS
favicon.ico apple-icon.png    the site icon, a Greek hippocampus (Next adds the <link> tags itself).
icon.svg                      The .ico holds 16/32/48 px on a paper disc (visible on light and dark
                              tabs); icon.svg is the same mark, its colours following
                              prefers-color-scheme; apple-icon.png is the mark at 180 px
(landing)/                    landing  ->  /
  page.tsx page.module.scss   SiteLoader + CatalogProvider > LandingScreen(tv=<TvLanding/>)
                              around ProgressBar, LandingMain, LandingFooter, ScrollCue
  landing-layout/
    LandingMain/              sections/ Opening (renders Journey inside it;
                                        + story-layout.ts, opening-timeline.ts)
                                        Suites Compare Day Island (+ IslandRose/
                                        island-scene.ts island-*.ts) Gallery
                                        (+ GalleryDetail/ GalleryPaper/
                                        gallery-layout.ts)
                              main-utils/ SectionHeading DetailsButton fit-text.ts
                              main-hooks/ useHashScroll useInView
                              aside/MainAside/ (+ aside-light.ts)
    LandingFooter/            FooterFragments/ (+ closing-layout.ts: the helix and the shell)
                              footer-utils/ FooterContent/ FooterInfo/ (the info tabs)
                                            FooterLegal/ credits.ts
    overlays/                 ProgressBar/ ScrollCue/ ("Role para baixo")
                              SuiteViewer/ (a suite's photos and details, by portal)
    LandingScreen/            picks the TV or the normal landing
    PhotoFragment/            a photo in fragments (the sections, the footer and SuiteViewer)
  landing-tv/                 TvLanding/ TvArc/ TvSection/ tv-chapters.ts
                              TvBooking/ TvBookingPanel/ (the booking mode, "Sua reserva")
                              tv-scroll.ts (▼ ▲ scroll the text that does not fit)
                              TvIsland/ (+ tv-island.ts) IslandMini/ ("A ilha": the map)
ambientes-3d/                 switched off (no page.tsx), scaffold for the 3D route:
                              [ambiente]/ _r3f/SceneCanvas/ ambients-layout/AmbientsMain/
                              (SceneControls SceneInfo SceneLayout SceneTopBar), all empty
acomodacoes/                  /acomodacoes           (accommodations-layout/AccommodationsMain/
                                                      AccommodationsSkeleton/
                                                      TvRedirect/ (on a TV, to the TV landing))
  [codigo]/                   /acomodacoes/<codigo>  the suite page:
    booking-layout/           BookingMain/ (state) BookingScreen/ (picks the version)
                              BookingDesktop/ BookingCapsule/ BookingSkeleton/
    booking-mobile/           BookingMobile/ SuiteThumbs/ DetailsPanel/ SuiteDetailsTabs/
minhas-reservas/              /minhas-reservas       (my-bookings-layout/MyBookingsMain/
                                                      NextStayCover/ BookingTicket/
                                                      BookingGroup/ CancelledList/
                                                      MyBookingsTv/ TvPostcard/
                                                      BookingsEmpty/ (the postcard)
                                                      PixPanel/
                                                      + my-bookings-utils.ts cancel-deadline.ts)
                                                     (my-bookings-hooks/ useCancelFlow.ts
                                                      usePixFlow.ts)
dados-da-conta/               /dados-da-conta        (account-data-layout/AccountDataMain/
                                                      DataCard/ DataField/ NameCard/
                                                      EmailCard/ PasswordCard/ PasswordRules/
                                                      DeleteCard/
                                                      CardActions/
                                                      + account-data-utils.ts delete-hold.ts)
                                                     (account-data-hooks/ useCardKeys.ts)
pix/                          /pix                   (pix-layout/PixMain/)
confirmar-email/              /confirmar-email       (confirm-email-layout/ConfirmEmailMain/)
redefinir-senha/              /redefinir-senha       (reset-password-layout/ResetPasswordMain/)
not-found.tsx error.tsx      the 404 and the error page (StatusPage: "Voltar ao início",
                              "Tentar de novo"), both noindex
_shared/
  catalog/                    CatalogProvider/ (one catalogue fetch per screen, + useCatalog.ts:
                              in the landing page, and in the root layout with onlyUnder
                              /acomodacoes, so the header's steps share it)
                              FactList/ CatalogStatus/ catalog-shards.ts (used by the landing
                              and /acomodacoes)
  booking/                    the stay and its controls, shared by the suite page and the TV
                              booking mode: BookingStage/ SuiteDrawers/ SuiteFacts/ SuiteChooser/
                              DatePopover/ GuestStepper/ BookingTab/ HoldButton/ PanelContent/
                              booking-hooks/ useBookingState.ts (the stay)
                              booking-utils/ booking-view.ts (BookingView) suite-sections.tsx
                                             booking-state.ts booking-dates.ts calendar-keys.ts
                                             next-stay.ts (the next-stay texts)
  hold/                       hold-machine.ts (the one hold machine: HOLD_MS.book 1.2 s,
                              HOLD_MS.danger 2 s) DangerHoldButton/ useConfirmClick.ts (the
                              "segure para …" of the actions with no way back: deleting the
                              account, cancelling a booking)
  forms/                      AccountField/ FeedbackButton/ RevealButton/ ("Mostrar" a password)
                              FieldError/ (the role="alert" line) account-rules.ts
                              form-feedback.ts (the account panel and /dados-da-conta)
  status-page/                StatusPage/ (the card of the 404 and the error page)
  text/                       VanishText/ (letters that enter and vanish; landing and /acomodacoes)
  site-header/                SiteHeaderLayout/ SiteHeaderMobile/ SiteHeaderMobileAccount/
                              SiteHeaderDesktop/ SiteHeaderTv/ SiteHeaderBooking/
                              ActiveSectionProvider/ (the active section, for the header and
                              the aside)
                              header-hooks/ useActiveId useActiveSection usePillIndicator
                                            useHeaderHidden useMenuFocus scroll-to-section
                              header-utils/ header-items.ts header-routes.ts AccountTabs BookingSteps
                                            HeaderAccount HeaderBrand HeaderCta
                                            HeaderIcons HeaderNavList LequeHint SectionLink
  panels/                     PanelProvider/ (+ usePanels.ts) SidePanel/
    settings-panel/           SettingsPanel/ SettingsProvider/ (+ useSettings.ts
                              useOptionalSettings.ts)
                              settings-sections/ Presets Pointer Letters Graphics Speed Accessibility
                                                 Screen ("Modo TV")
                              settings-controls/ ColorPicker DemoVideo FontPicker PhotoShapePreview
                                                 PresetPicker SegmentedChoice SettingSwitch
                                                 ShapePicker TextSizePicker
                              settings-utils/ settings-options.ts settings-routes.ts
                                              settings-script.ts account-settings.ts
                              settings-hooks/ useAccountSettings.ts (Settings + theme ↔ account)
                                              usePhotoLevel.ts ("Gráficos" → sizes + quality)
                                              usePhotoQuality.ts (the "Gráficos" level)
    account-panel/            AccountPanel/ AccountPerks/
                              ProfilePhrase/ ProfilePicker/ (cover and photo choice)
                              NextStay/ (the next-stay reminder)
                              StaysBlock/ MilosClock/ (the SignedIn blocks)
                              account-views/ SignIn SignUp ForgotPassword EmailSent SignedIn
                                             _account-view.scss (the mixins the four guest
                                             views share)
                              account-hooks/ useSwapMotion.ts (the soft swaps of SignedIn)
                              account-utils/ account-fields.ts account-views.ts page-turn.ts
                                             stays-text.ts photo-upload.ts swap-motion.ts
                                             social-items.ts (empty)
  settings-capsule/           SettingsCapsule/ ThemeToggle/ SettingsButton/
  smooth-scroll/              SmoothScrollProvider/ (Lenis + ScrollTrigger) keyboard-scroll.ts
  auth/                       AuthProvider/ (+ useAuth.ts; session from GET /api/auth/me; status loading|ready;
                                             changeName; syncSession: refresh, then /me)
                              GuestAvatar/ ProfileIcon/ auth-utils.ts (Guest + toGuest;
                                                        createdAt from criado_em)
                              guest-profile.ts profile-store.ts profile-catalog.ts
                              useGuestProfile.ts
  overlays/                   SectionCurtain/ CurtainLink/ CustomCursor/ TouchEffect/
                              SiteLoader/ (+ site-loader-script.ts, site-loader-photos.ts, loader-inert.ts)
  lib/                        gsap.ts motion.ts scroll-frame.ts section-nav.ts header-bottom.ts
                              keyboard.ts pages.ts sun.ts (Milos time, sunrise/sunset)
                              dates.ts (the hotel's calendar: todayInAthens, dayToUtc,
                              daysBetween, numericDate, countdownText "Hoje"/"Amanhã"/"Em N dias")
                              two-digits.ts ("07") link-token.ts + useLinkToken.ts (the
                              #token= of an e-mail link, kept in sessionStorage for a reload)
                              photo-quality.ts photo-level-script.ts ("Gráficos": photo weight)
                              theme/ theme-switch.ts (the theme change: circle reveal, or the cascade)
                              dialog/ useModalFocus.ts (inert outside, Tab trap, Esc, focus back)
                              device/ pointer-kind.ts usePointerKind.ts useTvMode.ts
                                      tv-preview.ts useMediaQuery.ts tv-detect.ts tv-script.ts
                                      tv-booking-request.ts (a TV page → the booking mode)
                                      spatial-nav.ts useSpatialKeys.ts (the remote's arrows)
                                      useIdleHint.ts (the TV key hint)
                                      header-cut.ts usePhoneHeader.ts (the phone/desktop cut
                                      of the header, the same numbers as _breakpoints.scss)
                              data/ places.ts photos.ts day-moments.ts hotel-info.ts
                                    suite-details.ts place-notes.ts island.ts
                                    number-words.ts photo-paths.ts
                              api/ core/ client.ts session-refresh.ts schema.d.ts (generated)
                                         api-detail.ts (the API's "detail", or a fallback)
                                         types.ts (empty)
                                   endpoints/ accommodations.ts (catalogue) auth (login, register,
                                              password reset, me, logout,
                                              changeName, changePassword, requestEmailChange,
                                              confirmEmailChange, deleteAccount,
                                              refreshSession) appearance (profile)
                                              preferences.ts (GET/PATCH /api/preferencias)
                                              bookings (the guest's, by cursor; the next stay; createBooking, cancel)
                                              chat payments (empty)
                                   hooks/ useAccommodationTypes.ts useBookings.ts useNextBooking.ts
                                          useRecentBookings.ts useRefreshOnReturn.ts
_styles/                      GLOBAL SCSS only (see below)
```

**Imports.** One exception first: the files `next.config.ts` imports
(`app/_shared/lib/photo-quality.ts` and `data/photo-paths.ts`) use relative
paths, because Next loads the config with a plain `require` that does not
know `@/` (`next-config.test.ts` guards it).
Everywhere else, a file in another folder is always imported with the `@/` alias
and its full path from `front-end/`, e.g.
`@/app/_shared/site-header/SiteHeaderLayout/SiteHeaderLayout`. That holds
going up (never `../`) and going down (a `page.tsx` imports its own
`*-layout/` component as `@/app/<rota>/…` too). `./` is only for a file in the
same folder: a component's own `.module.scss`, the file a test tests, a
provider's hook next to it. The same goes for `vi.mock()` and `import()` in
tests: the path is the one the code imports.

`public/` holds verbatim assets:

- `photos/` (+ `thumbs/`): hotel and island-spot photos in `.webp`;
- `photos-hd/`: 3840 px versions of the 12 hotel photos, same names. Only the
  suite page photo uses them, through `photoSrcSet()` (`srcset` +
  `sizes="100vw"`): the browser picks the HD file on screens wider than the
  normal photo, and the normal one on phones;
- `videos/settings/`: the Settings demos (`.webm` + `.mp4`);
- `brand/`: the logo (`logo-light.svg`, `logo-dark.svg`). The root README
  shows it through `<picture>` (`prefers-color-scheme`); the site does not
  use it yet;
- `scenes/`: reserved for the 3D `.glb` files, empty for now.

## Backend proxy (development only)

- The backend is a separate repo (FastAPI). It serves everything under `/api` and
  has no CORS, so the browser must stay on the website's origin.
- `next.config.ts` has `async rewrites()`. It returns `[]` unless `NODE_ENV` is
  `"development"`. In development it forwards `/api/:path*` to
  `${API_URL}/api/:path*`, keeping the `/api` prefix (the backend's ADR 0020).
- `API_URL` defaults to `http://localhost:8000` (the backend on the host, for
  `pnpm dev` without Docker). Compose sets `http://host.docker.internal:8000`,
  because inside the container `localhost` is the container.
- Order: backend on `:8000` first, then the website. Check
  `http://localhost:5173/api/health`. Without the backend, `/api/*` answers 500
  (`ECONNREFUSED`).
- Call the API through `client` (see [API client](#api-client-_sharedlibapi)),
  with the relative `/api/...` path, never the backend's origin.
- The backend's `AUTH_ORIGIN` must be the website origin
  (`http://localhost:5173`), so the reset-password link opens `/redefinir-senha`.
- `next build` emits no rewrites; production (standalone) is unchanged, and
  forwarding `/api` there is the deployment's job.
- Editing `next.config.ts` restarts the dev server by itself. A new `API_URL` in
  compose needs the container to be recreated (`docker compose up -d`).

## API client (`_shared/lib/api/`)

- **One door.** Import `client` from `@/app/_shared/lib/api/core/client`. It is
  `openapi-fetch` typed with `paths` from `core/schema.d.ts`. Never call `fetch`
  for the backend.
- **Use:**
  - `const { data, error, response } = await client.GET("/api/auth/me")`;
  - `client.POST("/api/auth/login", { body: { email, senha } })`.
  - A wrong path or a missing required field is a TypeScript error.
- **Errors.** It does not throw on an HTTP error: check `error` or
  `response.status`. It throws only when the network fails or the request
  times out.
- **Timeout.** `client.ts` passes `withTimeout()` (`core/timed-fetch.ts`) as
  the client's `fetch`: after `REQUEST_TIMEOUT_MS` (15 s) without the
  response headers, the request aborts with a `TimeoutError`, which every
  endpoint's `catch` already turns into its network message. The caller's
  own `signal` still aborts. The refresh middleware uses the same `fetch`
  (`options.fetch`), so it has the timeout too.
- **Session refresh (#57).** The access cookie lasts 5 minutes. A middleware
  (`core/session-refresh.ts`, registered in `client.ts`) turns a `401` into one
  `POST /api/auth/refresh` and repeats the original request, so screens never
  handle an expired token.
  - **A write that still gets a `401`** (the refresh failed) answers
    `reason: "signedOut"` instead of the API detail: `createBooking` (the
    pill opens Entrar), `cancelBooking` ("Sua sessão terminou. Entre de novo
    para cancelar.") and `requestPixPayment` ("… para pagar."). The other
    errors read the API's `detail` through `core/api-detail.ts`
    (`apiDetail(error, fallback)`), shared by `auth.ts` and `payments.ts`.
  - Not for `401`s from `/api/auth/login` (wrong password) or the refresh itself.
  - Concurrent `401`s share one refresh (a single promise).
  - The request is cloned in `onRequest`, because after `fetch` a POST body is
    already read. Refresh and retry use the plain `options.fetch`, which skips
    the middleware (no loop).
  - When the refresh answers `401`, `onSessionExpired` listeners run. The
    `AuthProvider` clears the guest only if someone was signed in, and the
    `AccountPanel` opens Entrar with "Sua sessão terminou…".
  - **Session hint.** `AuthProvider` asks `/me` on load only when
    `localStorage["session"]` is `"1"` (`hasSessionHint` / `setSessionHint`
    in `auth/auth-utils.ts`). It is set after a sign-in, and cleared on
    sign-out, on account deletion and on session expiry (the refresh
    answered `401`). It holds no secret: the API still decides. A visitor who
    never signed in makes no `/me` call, so the console shows no `401`s.
    Without storage, it asks every time.
  - **`/me` on load.** `fetchSessionUser()` returns the user (200), `null`
    (401: no session) or **rejects** (no network, timeout, 5xx: the API
    could not be asked). Either way without a user the site shows the
    visitor and becomes `ready` (it never hangs), but the hint stays: only
    the expired-session notice clears it. A `401` from `/me` alone is not
    proof (the refresh may have failed on the network), and a signed-in
    guest who reloads while the API is down is not forgotten. `signIn`
    treats a `/me` that fails like one without a user ("Não foi possível
    abrir a sua sessão…"); `syncSession` keeps the guest; `signOut` clears
    the guest even when `logout` rejects.
  - No token is ever read or stored in JavaScript.
  - Tests build their own client with an absolute `baseUrl` and a fake `fetch`
    (Node's `Request` rejects relative URLs).
- **Browser only.** There is no `baseUrl`; the path is relative (`/api/...`, same
  origin, see "Backend proxy"). A relative URL does not work during SSR, so call
  it from client components (effects, handlers). The HttpOnly session cookies go
  by themselves.
- **Types.** `core/schema.d.ts` is generated ("Do not make direct changes") and
  committed, so nobody needs the backend just to type-check. When the backend
  contract changes, start the backend and `pnpm dev`, then run `pnpm api:types`
  (Docker: `docker compose exec website pnpm api:types` from `docker/`). It reads
  `http://localhost:5173/api/openapi.json` through the dev proxy. Commit the new
  file.
- **New endpoint.** Add a typed wrapper in `endpoints/<area>.ts` only when a
  screen needs one; the empty files are the places kept for that.
  - The wrapper also translates the API's Portuguese fields into the English
    names the screens use (e.g. `toAccommodationType()`), so a screen never reads
    `schema.d.ts` names directly.
  - The wrapper also reads the HTTP status, so a screen never checks
    `response.status`: it gets a result already interpreted (`{ ok: true }`
    or `{ ok: false, … }`, like every function in `endpoints/auth.ts`). A
    `422` goes through one helper (`fieldErrors()`), which puts each `msg` on
    the field named by the last `loc` item.
  - A screen that reads it gets a hook in `api/hooks/` (`useThing.ts`) with
    `{ data, error, loading, retry }`. It is a small hook on `useEffect`, not a
    data library (no React Query), to keep the dependencies as they are.
- **IntelliSense.** pnpm's symlinks are made inside the Linux container, so VS Code
  on the Windows host may not show these types. Use the dev-container; the
  container's `pnpm typecheck` checks them either way.

## Data flow worth knowing

- **One source per fact.**
  - Places: `lib/data/places.ts` (the hotel, the journey, one place per
    accommodation type in `suite-details.ts`, and the extras). Photo paths:
    `photoSrc()` / `thumbSrc()` (`photo-paths.ts`, re-exported by `places.ts`).
    Which photos have an HD version, and their widths: `photoSrcSet()` (same
    file). The thumbnail of a photo that already comes as an address (the
    API's, the suite page's): `photoThumb(src)`, same file; an address
    outside `/photos/` stays as it came.
  - What the API does not send about a type (extra photos, plan, tech,
    units): `suite-details.ts`, keyed by the API `codigo`. `withDetails(type)`
    merges them; the API always wins (name, rate, capacity, main photo,
    description, amenities). A code with no details (the old `duna` / `mare` /
    `terraco`) shows only the API fields. No price lives in the front.
  - Hotel totals (keys, categories, staff): the text writes none. Never
    hard-code a total; one would have to come from the catalogue.
  - Gallery photos: `photos.ts`.
  - "Sol a sol" moments: `day-moments.ts` (`DAY_START` / `DAY_END` come from
    the first and last moment).
  - Address, contact, policies, the opening hours (`BREAKFAST`, `SPA_HOURS`…,
    written with `hoursText()`) and the hotel constants (check-in, drive
    times): `hotel-info.ts`.
  - The short note under each place and suite (`PLACE_NOTES`,
    `SUITE_NOTES`): `place-notes.ts`, built from those hours, never typed
    twice. A suite note never carries the capacity (that is the API's).
  - "A ilha" (Milos spots, routes, map frame): `island.ts`.
  - Counts written in words ("seis lugares"): `numberWords()` in
    `number-words.ts`, always from the data length.
  - Nav items: `site-header/header-utils/header-items.ts`.
  - Which header each route gets (#37): `site-header/header-utils/header-routes.ts`
    (`getHeaderVersion`, `showsAccount`), in the shape of `settings-routes.ts`,
    matched by `startsWith`:
    - `landing` (the sections; also every route without a rule);
    - `booking` (`/acomodacoes` and `/acomodacoes/<codigo>`):
      `SiteHeaderBooking`, the brand and `BookingSteps` ("Acomodações › <suite
      name>") in the same pill, at every width, with no sections and no
      Reservar. `bookingStep(pathname)` says the step. On the list, the second
      step is a dimmed, unclickable "Sua suíte"; on a suite page it is the
      suite name, read from the catalogue (`useAccommodationTypes`), or "Sua
      suíte" while it loads or for an unknown code. The current step has
      `aria-current="page"` and the sliding pill (`usePillIndicator`; it
      turns its transition on, `data-pill-ready`, only after the first real
      measure, so on a new page it appears in place instead of sliding from
      the left). Where
      the mobile header would show, only the brand and the current step stay;
      on a suite page there the name leaves (it is the page title) and
      "Acomodações" becomes a round glass "‹" back button (4.6rem, like the
      account circle; its text is visually hidden), with no sliding pill.
      With the phone page (`BookingMobile`) the header has no pill glass and
      sits over the photo: the back button on the left, AEGIR centred in
      light ink, the account on the right.
      On a TV the pill is 1.5x (no TV header there). The suite step has an
      explicit px width (its text's, measured in `BookingSteps`) that
      transitions with the sliding pill (0.55s, same curve), so the header
      grows and shrinks smoothly instead of jumping when the step text
      changes (Neto's call, 2026-12-06). Its label is `width: max-content`:
      as a block it took the step's old width, and the new name was cut.
      A `ResizeObserver` on the label re-measures when the text changes size
      without changing name (the web font arriving, the Ajustes text size,
      zoom); measuring only on a name change left the name cut;
    - `account` (`/minhas-reservas`, `/dados-da-conta`):
      `AccountTabs` (Minhas reservas and Dados da conta, both links) inside the same desktop pill, with the active page
      marked by `aria-current="page"` and the same sliding pill
      (`usePillIndicator`, shared with `HeaderNavList`). Where the landing
      shows its mobile header (below 880px, and up to 1023px with Grande or
      Maior text), `SiteHeaderMobileAccount` shows instead and opens a plain
      list rather than the fan of section cards. Both mobile menus share the
      keyboard rules (focus on open, Esc, Tab trap, focus back to the button,
      close on desktop width) in `header-hooks/useMenuFocus.ts`. On a TV these
      pages keep the desktop pill at 1.5x (no TV header there);
    - `brand` (`/redefinir-senha`, `/pix`, `/confirmar-email`): only AEGIR, no tabs, CTA or account.
    - The account circle (`HeaderAccount`) shows on `/` exactly and on the
      `account` and `booking` routes (`showsAccount`), never on `brand`.
      Signed in, its name starts with what it shows ("Olá, Ana. Sua conta,
      Ana Souza"), so voice control finds it by the visible label.
    - The TV look of the shared pieces (brand, links, Reservar) is scoped with
      the `in-tv-header` mixin (`SiteHeaderTv` marks its root `data-tv-header`),
      not `on-tv`, so the desktop pill on a TV keeps its own size.
  - Page paths and the booking button: `lib/pages.ts` (`PAGES`, `CTA`).
    Every "Reservar" (header, hero, Suites, Compare, footer) goes to
    `PAGES.accommodations` through `CurtainLink`, never `SectionLink`, which
    only scrolls to a section.
  - The TV chapters (`landing-tv/tv-chapters.ts`) read the same data; they never
    copy it.
  - Accommodation types (name, capacity, nightly rate, main photo,
    description, amenities): only the API, through `endpoints/accommodations.ts`
    and `useAccommodationTypes()`. `suite-details.ts` never repeats one of
    these fields (one source per fact).
    - The landing fetches once, in `CatalogProvider` (wrapped around
      `LandingScreen` in `(landing)/page.tsx`, not in the root layout).
      `LandingMain` (Suites and Compare), `TvLanding` (`tvChapters(catalog)`)
      and the footer read it with `useCatalog()`, so one error and one
      "Tentar novamente" cover all of them.
    - The suite places in `places.ts` (loader slices, footer) show before the
      catalogue: their photo is the first of `photos`, and the footer swaps
      the alt text for the API name when the catalogue arrives.
    - The count comes from the API, never from the text (3 or 6 types both
      work).
    - Suites: with 3 or more types, a 3-sided prism in a sticky stage that
      turns 120° per suite; with fewer types, or with reduced motion, a
      still grid (`data-static` / the `less-motion` mixin).
    - Compare: one card per type, in three modes on `data-mode`: `pin`
      (sticky row moved by the scroll, wide screens), `carousel` (up to
      720 px, or when the card does not fit the height) and `grid` (reduced
      motion). The rows come from `compare-rows.ts`: only "Hóspedes" is
      required (API); Área, Cama, Piscina and Lá fora appear when some type
      has them in `suite-details.ts`, and "Só nesta" lists the amenities
      not every type has (short cards, so `pin` fits). The nightly rate is
      in the card foot.
    - `useInView` also fires when the element covers the threshold of the
      viewport height: the pinned sections are taller than many screens, so
      their visible ratio never reaches it.
  - Photo URLs always go through `photoSrc()` / `thumbSrc()`. The one exception
    is the API's `foto_url` (`/acomodacoes`, the landing and the TV), which is
    used as it comes (`PhotoFragment src`, `TvItem.src`).
- **Suite viewer** (`(landing)/landing-layout/overlays/SuiteViewer/`). The
  "Fotos e detalhes" button (`main-utils/DetailsButton/`) in Suites and
  Compare opens it.
  - `openCode` lives in `LandingMain`, which passes the same `withDetails`
    list. The viewer opens by `createPortal` in `<body>`. There is no URL
    hash: it is a layer, not a place.
  - Photos by room (tabs), arrows and swipe. Three detail tabs: "A suíte",
    "Tecnologia" (only when the type has tech) and "Para saber" (the nightly
    rate and "Reservar esta suíte", to `CTA.href`). A type with no details
    shows only the API photo and fields.
  - No blank flash between photos or suites:
    - every suite's cover is preloaded once the catalog arrives (`warm`:
      `getImageProps` + a detached `new Image()` with the same `srcset` and
      `sizes`, once per photo; not `preload()` of `react-dom`, whose unused
      `<link rel="preload">` turned into console warnings);
    - the open suite's other photos are preloaded too;
    - the old photo stays underneath until the new one loads
      (`PhotoFragment` `onLoad`), and then the "luz na cal" sweeps it in.
      The leaving photo keeps the same React key it had, so the loaded
      image moves under instead of mounting again empty.
  - The detail tabs swap at once, with no fade (a fade showed the old pane
    under the new one and blinked on quick clicks); the tab pill carries
    the motion. Both scroll boxes keep `scrollbar-gutter: stable`, so a
    short tab without a scrollbar does not widen the text.
  - Focus: `lib/dialog/useModalFocus.ts`, shared with `SidePanel` (and the
    phone stay sheet). The rest of the page goes `inert`, Tab is trapped, Esc
    / Back closes, and the focus returns to the opener without scrolling.
    The trap skips controls inside `[hidden]` or `[inert]` (the hidden
    booking tab): the browser never focuses them, and counting one as first
    or last let Tab escape.
  - Scroll: `holdScroll(true)` in `section-nav.ts` stops Lenis and sets
    `overflow: hidden` on `<html>`. It is a counter: each `true` needs its
    `false`, and only the last release restarts the page, so a dialog that
    closes over another does not free the page under it.
    `SmoothScrollProvider` checks `isHeld()`, so a panel that closes
    meanwhile does not restart the page scroll. It also follows
    `(prefers-reduced-motion: reduce), (hover: none)` live
    (`useMediaQuery`): turning reduce motion on destroys Lenis at once,
    turning it off brings it back.
- **Island** (`LandingMain/sections/IslandSection/`, `#ilha`, between Day and
  Gallery): Milos on a relief map (`public/photos/map-milos-{light,dark}.webp`,
  Web Mercator, 3600 px), with the spots of `island.ts`. The map credit is
  one short line in the corner ("© OpenStreetMap · Relevo: AWS Terrain
  Tiles", a link to openstreetmap.org/copyright): the OSM attribution
  guideline requires it legible and near the map, so never hide it. While
  the camera moves, the relief layer gets `will-change: transform` (only
  rescaled on the GPU) and loses it 250 ms after it stops (one sharp
  redraw); the scrub is 0.3 s (0.25 on phones), so the map follows the
  scroll closely. Each spot card has
  its photo (`spot-*.webp`, `photo` + `photoAlt` in `island.ts`, through
  `PhotoFragment`); the site never says a photo is missing.
  - Two modes (`data-mode`, chosen by `pickIslandMode` in `island-mode.ts`,
    tested): `pin` (a sticky scene, on every width; the `::after` of the
    section is the run, `--il-run`; a scrubbed ScrollTrigger moves a camera
    from spot to spot, with a hold at each step) and `static` (reduced
    motion: the still map, the cards as a list; a pin draws its route and
    focuses its card). No JS: the stage is hidden and the cards are the
    list. The scene is keyed by mode, so a mode change remounts it clean.
  - On phones (below 768px, `ISLAND_PHONE`; `foldsCards`, tested) the `pin`
    card is folded (`data-fold` on the section): only the number, the trip
    ("De carro · 10 min", `.trip`, in place of the type and coast) and the
    name. "Detalhes" (`data-il-more`, an `aria-expanded` button top right of
    the panel; below 400px only its arrow shows) or a tap on the strip opens
    it (`data-open` on the card) like a drawer: the card is pinned to the
    panel top, so the title rises with the edge and the rest shows below
    it; closing, the panel goes down first and the rest leaves at the end.
    The next spot enters folded again; the leaving card stays open while it
    fades. The whole card used to take half the screen, and the map was
    squeezed between the header and the index (Neto's option B,
    2026-12-08). Open, the photo is a 5:2 band under the title (beside it,
    it would sit under the button). The map credit stays on the map there
    (folded cards hide the `cardFoot`).
  - The two map images are not in the server HTML: they mount only after the
    client picks the mode (the HTML parser would start both before the
    page decides).
  - The math is pure and tested: `island-map.ts` (projection, routes,
    `openPath`), `island-camera.ts` (cameras, scroll flight, van Wijk
    `zoomPath`), `island-labels.ts` (numbers that never overlap, name sides,
    the compass rose), `island-sea.ts` (the sea beyond the image). The engine
    `island-scene.ts` finds its nodes by `data-il-*` and only writes styles.
  - A card taller than the panel shrinks (`data-fit`): on a wide screen the
    section gets `data-fit="tight"` (every photo becomes a low band); then
    each card still too tall gets `tight` (no "Bom saber") and `tighter`
    (no photo). On a short phone (320x480), a card still too tall gets
    `data-clamp`: its text keeps the lines that fit (`--il-lines`, with an
    ellipsis), and `data-clamp="all"` also cuts the "De lá" answers to two
    lines. The cards panel never scrolls inside (`overflow: hidden`), so a
    swipe always moves the scene. On a tablet in portrait the photo is a
    small square beside the title. On a phone the fit is measured with
    every card open (folded, they always fit).
  - On the phone the cards share one grid cell, so the panel would always be
    as tall as the tallest card. `fitPanel` (`island-scene.ts`) gives it the
    height of the card shown (folded or open on a phone), tweened with the
    swap (instant on a jump), so the index sits right above the card.
    `measure()` clears that height first: the map, the index and the name
    blockers are measured at the tallest card (folded, on a phone), and the
    fit asks each card's height (a taller hidden card overflows, which
    `scrollHeight` does not count). Wide screens keep the natural height.
  - A click on a number or the index flies there (van Wijk) and moves the
    page with it, frame by frame (`scrollNow` in `section-nav.ts`); wheel,
    touch or a scroll key hands control back to the scroll in 600 ms.
    "Pular o mapa" jumps to the next section and focuses it (`focusSection`).
  - The map names avoid the header, the settings capsule
    (`[data-settings-capsule]`) and the aside dots (`[data-aside-dot]`).
  - The sea canvases are built in idle time after the loader, one map at a
    time, never on the TV. A hidden card always has `transform: none`: an
    interrupted swap left a 14 px offset that made the panel scroll.
- **Gallery** (`LandingMain/sections/GallerySection/`): the photos of
  `photos.ts` as a pile of printed copies. No filters.
  - Three modes (`data-mode` on the section): `scene` (tablet and desktop: a
    sticky stage in a tall section; the scroll scrubs a GSAP timeline that
    pushes one copy per step, then spreads them on the table), `phone`
    (up to 720px: a deck you drag, Anterior / Próxima and "Ver todas") and
    `static` (reduced motion and no JS: the grid). The server renders
    `static`; the client picks the mode before the first paint.
  - The math (pile, contact sheet, captions, deck order) is pure and tested
    in `gallery-layout.ts`; the component only measures and writes styles.
  - The section height is one screen plus `--ga-run` (px, set on
    `refreshInit`): the `sceneTimeline()` total in steps of the shared ruler
    (10 units per step, so the pile of copies is about 3 steps). The
    spread takes 8 units and a returning copy is opaque at 30 % of its path:
    with 4 units and a slow fade, the copies crossed the screen in a few
    frames, half transparent, and the table flickered on scroll up and down.
  - The `.lift` shadow (the hand lifting a copy) has no layer of its own, so
    changing its opacity repaints the whole copy. It lives only in the pile
    (`lift` is 0 once the table opens); fading it during the spread repainted
    30 copies per frame and dropped frames.
  - Tab into a stacked copy jumps the scene to the open table first.
  - `GalleryDetail/` opens by portal with `useModalFocus` and `holdScroll`.
    Unmounting kills its photo and caption tweens whole (`tween.kill()`;
    `killTweensOf` with several targets left an unstarted tween and its
    `onComplete` alive), and the close callback checks it is still mounted.
    The copy flies from its place and back; arrows and swipe change photo.
    `returnFocus` sends the focus to the photo that is open at close time
    (not the one that opened it).
- **Settings** live in `settings-options.ts` (options, defaults, presets).
  - `settings-script.ts` applies them as `data-*` attributes on `<html>`: once
    inline in `<head>` (no flash), and again by `SettingsProvider` on every change.
  - "Gráficos" (Leve, Médio, Pesado) also sets the **photo weight**
    (`photoQuality`, `data-photo-quality`), never the design or the motion:
    - `lib/photo-quality.ts`: quality 50 / 75 / 80 and a density cap of
      1.5x / 2x / the screen's (1x looked soft on phones; Neto's call,
      2026-12-08). `photoSizes()` scales a `sizes` with
      `calc(<width> * factor)` so the browser picks the file of that density.
      `next.config.ts` lists the three qualities in `images.qualities` (any
      other `q` answers 400) and serves only WebP (`formats:
      ["image/webp"]`), cached for 30 days (`minimumCacheTTL: 2592000`):
      on a small server AVIF encoding is slow, and the `public/` photos
      never change without changing name. WebP costs the visitor about
      20% more bytes.
    - `usePhotoLevel(sizes, ref)` gives `PhotoFragment`, `GalleryPaper` and the
      `SuiteViewer` warm-up the `sizes` and `quality` of the level. Until the
      saved Settings arrive it returns the Médio (same HTML as the server).
      `usePhotoQuality()` gives only the level, for a photo that is not a
      `next/image` (the Island map).
    - Photos marked `data-photo-level` get the level **before they download**:
      `photo-level-script.ts` rides in the settings `<head>` script and, while
      the HTML streams in, rewrites the `sizes` and `q=` of every lazy marked
      `<img>`. React then writes the same text (the same `scaleSizes`), so
      nothing downloads twice. A photo that already started at Médio stays on
      it until the level changes.
    - The loader slices get their `srcset` from `site-loader-photos.ts`, an
      inline script right after them (no `<img>` preload in `<head>`).
    - The Island map (`islandMapSrc(file, level, phone)`): on the phone
      (`ISLAND_PHONE`, read once with the mode) every level uses the optimizer
      at 2048 px with its own quality; off the phone, Leve does (q50) and
      Médio and Pesado use the full 3600 px file. Both maps are lazy; the
      current theme's comes first.
    - It stays on the device (not in `ACCOUNT_KEYS`). Old saves without it
      get the level of the preset they matched (`readSettings`).
  - They are saved in `localStorage["settings"]` (`SETTINGS_KEY`).
  - The theme is separate: `localStorage["theme"]`, applied by the inline
    theme script in `layout.tsx`. With nothing saved, it follows the system
    (`prefers-color-scheme`), and `ThemeToggle` keeps following system changes
    until the visitor picks one.
  - The change goes through `switchTheme()` (`lib/theme/theme-switch.ts`):
    - a circle that grows from the bottom-right corner of the screen to the
      opposite one (View Transitions, `clip-path` on
      `::view-transition-new(root)`, `circle(0% → 142% at 100% 100%)`).
      The corner is a percentage of the transition layer itself, never a
      point measured on the page: on Android Chrome that layer starts at
      the top of the address bar, and a measured point drew the circle
      ~56px above the control (Neto's call, 2026-12-07);
    - on a page marked `[data-theme-cascade]` (the suite page, where the
      photo is the same in both themes), a cascade instead: each
      `[data-theme-piece]` (header, account, drawers, arrows, capsule, tab,
      Settings, the phone "Detalhes", the TV "Sua reserva") changes colour
      after a delay that grows with its distance from the control (up to
      480 ms), and a band of light (`[data-theme-sheen]`, added and removed
      by the script) crosses it. The CSS is in `_theme-switch.scss`
      (`data-theme-cascade-run`). A cascade page cascades even without View
      Transitions;
    - instant (only the toggle icon animates, in its own CSS) with reduced
      motion, a hidden tab, on Samsung Internet (`SamsungBrowser/` in the
      user agent: it draws the transition from the top of the address bar,
      so the whole page lifted during the circle; the corner origin does not
      fix that) and, on non-cascade pages,
      without View Transitions. A whole-page crossfade and a veil were tried
      and dropped: on phones they froze the screen for seconds;
    - the TV animates like any other screen when its browser has the API
      (Neto's call, 2026-12-06).
    While it runs, every `[data-theme-control]` gets `aria-disabled` and
    another request is ignored. A click on another control, a wheel or a
    touch ends it at once (the click is passed on).
  - `applyTheme` tells `onThemeChange` listeners the new theme and whether it
    was a choice (`saved`) or only the system changing. `ThemeToggle` listens
    so its icon follows a change it did not make.
  - **Signed in, the account keeps them too** (`GET` / `PATCH
    /api/preferencias`, `endpoints/preferences.ts`), through
    `settings-hooks/useAccountSettings.ts`, called by `SettingsProvider`
    (so `AuthProvider` wraps `SettingsProvider` in `layout.tsx`).
    - The account keeps the theme and every Settings key in `ACCOUNT_KEYS`
      (`account-settings.ts`). Smooth scroll, letters and speed stay on the
      device: they depend on its power, not on the person.
    - On sign-in, the account wins: what it has chosen replaces the device's
      value (and lands in `localStorage` as usual); what it has not chosen
      (`null`) gets the device's value in one `PATCH`. An account theme
      plays the circle, like a click; until it lands,
      the sync reads the target theme, so the old one is never sent back.
    - Then each change sends only what differs from the account. One `PATCH`
      at a time: changes made meanwhile leave together after it. A failure
      is not retried; the next change carries everything still missing.
    - A system theme change (`saved: false`) is never sent. Signed out,
      nothing talks to the API, and the device keeps the last copy.
    - The panel foot says where the choices live (`savedWhere` in
      `SettingsPanel.tsx`): this browser when signed out; signed in, the
      account, and that scroll, letters and speed stay in the browser (on the
      TV, which shows none of those three, only the account).
  - SCSS reacts through `:global(:root[data-…]) &` selectors and
    `_styles/base/_settings.scss`.
- **Section navigation** (`lib/section-nav.ts`): every link to a section goes
  through `SectionLink` → `scrollToSection` → `goToSection`. That updates the hash
  and, for far jumps, plays the `SectionCurtain` ("Indo para …").
  - **Page changes** use the same curtain: `goToPage(href, label, navigate,
    whenReady)` covers the screen, changes the route under it and keeps it
    closed (the `hold` promise) until `whenReady()` resolves, 8 s at most.
    Without a curtain or with reduced motion it returns `false` and the link
    goes on as a plain link. A page request while a curtain is moving is
    not dropped: it returns `true` and is kept (only the last one) until the
    curtain ends, then runs (behind a new curtain, or by `navigate` when
    there is none). The same target as the moving curtain, or a target that
    is already the current page by then, is skipped. A section request
    while moving is still ignored. `goToLanding(label, push)` is the trip to `/`:
    it waits for `landingReady()` (the landing at `/` with
    `[data-catalog="ready"]`) and marks the loader done first. Used by
    "Conhecer o hotel" on the empty `/minhas-reservas`: in `next dev` the
    landing took about 2 s, with the old page frozen, before it changed.
    `followWithCurtain(event, href, label, push)` does the same for any link
    (Ctrl/⌘/Shift/Alt or another button open a tab as usual; a link to the
    page already open does nothing, so a hash jump keeps its own behaviour).
  - **Every internal page change goes through the curtain.** Links use
    `overlays/CurtainLink` (a `next/link` whose click calls
    `followWithCurtain`; `label` overrides the name, e.g. the suite's name;
    `replace` uses `router.replace`; the caller's `onClick` runs first and
    a `preventDefault` there skips the curtain). Code that navigates by
    itself (after a booking, after deleting the account, the account
    panel's doors, the phone menu off the landing, the TV exits) calls
    `curtainTo(href, label, navigate)` and falls back to `navigate(href)`
    when it returns `false`. `curtainTo` sends `/` (with or without a hash)
    to `goToLanding`, any other page to `goToPage` with `pageReady`.
  - The curtain's name comes from `pageLabel(href)` in `lib/pages.ts`
    ("Acomodações", "Minhas reservas", "Dados da conta", "Nova senha",
    "Pagamento", "Novo e-mail", "O hotel"); a section on the landing uses
    `sectionLabel(id)` (`header-hooks/scroll-to-section.ts`).
  - `pageReady(path)` resolves when the page arrived: the address is `path`
    (or has left the page it started on, because on a TV `/acomodacoes`
    replaces itself with the landing), a `main` or `[data-catalog]` is in
    the DOM, and no `[data-catalog="loading"]` is left. The landing,
    `AccommodationsMain`, `BookingMain` and `MyBookingsMain` mark
    `data-catalog` while their fetch runs. `pageReady` gives up after 8 s,
    so it never polls forever.
  - Not animated: browser back/forward, reduced motion (instant swap), and
    `TvRedirect`, which already happens under the curtain that led there.
- **Scroll-driven scenes** use GSAP ScrollTrigger with `scrub`.
  No scene uses a GSAP `pin`: Opening, Suites, Compare, Island and the footer
  fragments use CSS `position: sticky` (the section height is the screen plus
  the run, set on `refreshInit`), so nothing jumps when the scene starts or
  ends. The math lives in plain `.ts` files (`story-layout.ts`,
  `closing-layout.ts`), so the components only read state and write styles.
- **The phone hero** (`placeCompactHero` in `story-layout.ts`): the text
  wins over the photo. Before the JS measures, the CSS gives the slot a
  starting height close to the result (70% of the text width plus the gaps,
  capped by the screen height, never below the floor), so the text below
  does not jump when the measure arrives. The photo shrinks first, down to `HERO_FLOOR` (100 px,
  `heroImageHeight`, tested); only when even the floor does not fit does the
  hero drop the lead (`data-tight="lead"`), then the Descobrir button. Below
  640px of height the CSS still hides the lead on purpose.
- **One scroll ruler for every scene** (`sceneRun(steps)` in `lib/motion.ts`):
  1.8 screens per step (20% less up to 720px), times the Settings speed
  (Calma 1.4, Rápida 0.65), read from `data-speed` on `<html>`. A step is
  one main change on screen: a Suites turn (`STEP`), two Island spots, 10
  Gallery units. Three scenes weigh their step, by Neto's call: an Opening
  place is 1.5 steps (`OPENING_WEIGHT`, the arrival asks for calm), a
  Compare card 0.5 (`CARD_STEP`) and the fragments footer 1.8 steps in all.
  A scene only says how many steps it has; never size a run in screens by
  hand. A speed change refreshes
  ScrollTrigger on the next frame, because `SettingsProvider` (the parent)
  writes `data-speed` after the scenes' effects run.
- **Section tops are cached** (`anchorTop` in `lib/section-nav.ts`, and the
  Day cards' centers): measured once, measured again only when `<body>`
  resizes or the window does. Reading layout on every scroll frame, after a
  scene had written styles, forced a layout per frame and made the Island
  stutter.
- **Nothing measures layout far from where it acts.** The fragments footer
  skips its frame (no `getBoundingClientRect`) while it is more than a
  screen away (an `IntersectionObserver` with `rootMargin: 100%`).
- **The header glass drops its blur while the page scrolls**
  (`useHeaderHidden` sets `data-moving` on the header root for 200 ms after
  the last scroll; the pill and the account circle use
  `--color-glass-moving`, almost opaque). The header shows when scrolling
  up, and its blur, redone every frame over the moving Island map, dropped
  the fps going up.
- **Keyboard scrolling** (`smooth-scroll/keyboard-scroll.ts`, wired in
  `SmoothScrollProvider`): holding an arrow key gives a smooth, continuous
  velocity instead of the OS key-repeat stutter. A TV remote sends the same keys.

## TV mode

- **Device kind.** `lib/device/usePointerKind.ts` (`usePointerKind`) returns
  `"mouse"`, `"touch"` or `"remote"`.
  - The value lives in a module store in `lib/device/pointer-kind.ts` (the
    `PointerKind` type is defined only there): one guess, one lock and one
    pair of pointer listeners for the whole page. The hook reads it with
    `useSyncExternalStore`: `"mouse"` on the server and during hydration,
    then the guess, with no hydration warning.
  - `"remote"` comes from `isTvDevice()`: a TV marker in the user agent, or
    only the arrow keys (no touch and `pointer: none`). Screen width is not
    used: a TV usually has fewer CSS pixels than a big monitor.
  - The rule itself lives in `lib/device/tv-detect.ts`
    (`TV_USER_AGENT_MARKERS`, `userAgentSaysTv`, `keysOnly`, `PREVIEW_HASH`).
    It has no `"use client"` and its functions are pure and written in old
    JavaScript (`var`, `for`, `indexOf`), because `lib/device/tv-script.ts`
    copies them with `.toString()`. Never add `"use client"` to `tv-detect.ts`
    or `tv-script.ts`: `layout.tsx` (a Server Component) imports the script.
  - `"remote"` is decided once, on the first read, and kept for the whole
    visit (`locked` in the store), so the landing never swaps mid-use.
  - For `"mouse"` / `"touch"`, the guess is confirmed by the first real touch or
    mouse move. Samsung phones with an S Pen report `pointer: fine`, so CSS
    alone gets them wrong.
- **TV or not.** `lib/device/useTvMode.ts` (`useTvMode`) is true for a `#tv`
  hash, or for `"remote"` when the switch did not turn it off. It reads one
  value through `lib/device/tv-preview.ts` (`getTvRequest`: `"on"`, `"off"`
  or `"auto"`, with `useSyncExternalStore` on `hashchange`, `popstate` and
  `URL_CHANGE_EVENT`, see below).
- **The "Modo TV" switch** (Settings, section "Tela") is for testing only
  (Neto's call, 2026-12-06). It shows on `/` (both landings), and on
  `/acomodacoes` and the suite page, where turning it on goes to the TV
  landing (`TvRedirect`). It shows only outside
  production: `TV_SWITCH_SHOWN = process.env.NODE_ENV !== "production"` in
  `settings-routes.ts`, the default of `getRouteSettings`'s third argument
  (`tvSwitch`), so `next dev` and the tests (`"test"`) see it. In a
  production build the section is gone and a real TV always stays in TV;
  `#tv` works everywhere. `setTvMode` in `tv-preview.ts` adds or removes
  `#tv` with `replaceState` and, to switch a real TV off, sets `data-tv-off`
  (`TV_OFF_ATTRIBUTE`) on `<html>`. Nothing is saved: a reload goes back to
  what the device is. While a panel is open, the TV arc does not take the
  focus.
- **Other media queries.** `lib/device/useMediaQuery.ts` is the generic hook
  (e.g. the `CustomCursor` asks `(hover: hover) and (pointer: fine)`, a
  different fact from the pointer kind).
- **TV styles: `data-tv` on `<html>`.** `lib/device/tv-script.ts` runs in the `<head>`
  before the first paint, on every route. It sets `data-tv` on a TV (decided
  once, and not with `data-tv-off`) or with `#tv`. React never writes it: `useTvMode` starts as `false`
  and would make the page flash.
  - **Address changes.** `pushState` / `replaceState` fire no event, so the
    script wraps them to dispatch `URL_CHANGE_EVENT` (`"aegir:urlchange"`,
    from `tv-detect.ts`). It runs before Next, which wraps `history` again
    after hydration and calls what it found (ours), so Next's own
    navigations notify too. The script and `tv-preview.ts` both listen to
    `hashchange`, `popstate` and that event, so the CSS marker and the hook
    never drift apart. The marker is only rewritten when it changes
    (`section-nav.ts` replaces the hash on every scrolled section).
  - **The event is deferred.** The wrapper updates the marker at once
    (`sync()`), but dispatches `URL_CHANGE_EVENT` in a `setTimeout(…, 0)`:
    Next calls `pushState` inside a `useInsertionEffect`, and a synchronous
    event would reach `useTvMode`'s `useSyncExternalStore` and schedule an
    update there ("useInsertionEffect must not schedule updates").
  - **`#tv` follows the links.** `keepTvPreview(href, hash)` in
    `tv-booking-request.ts` swaps the link's own hash for `#tv` while the
    preview is on. `curtainTo` applies it, and `followWithCurtain` pushes the
    kept address itself when there is no curtain (reduced motion), since the
    `<a href>` lacks `#tv`. A real TV (user agent) needs none of this.
  - In SCSS (`tools/_breakpoints.scss`): `on-tv` (the marker only),
    `from-wide` (width only, `$wide: 2560px`, a big monitor, never "TV"),
    `wide-not-tv` (the big monitor but not the TV: for a page that already
    grows with `zoom` and must undo the mixins' own wide growth, as
    `/dados-da-conta`), and `wide-or-tv` (both, for panels and shared
    controls).
  - `:root[data-tv]` adds specificity. When a state (`[data-open]`, `:hover`…)
    changes the same property, the TV block changes only a CSS variable the
    base rule reads (see `--panel-out` in `SidePanel.module.scss`).
  - `data-tv` is not `data-tv-landing`: the first means "this is a TV", the
    second "the coverflow is on screen".
  - **The rem follows the TV screen.** The TV header, panels and capsule are
    sized in `rem` for a 1920x1080 frame (1rem = 10px). With `data-tv`,
    `_styles/base/_tv.scss` sets the `<html>` font size from the 16:9 frame
    (`tv-rem` mixin), capped at today's 62.5%. A TV that reports 960x540 gets
    1rem = 5px, and everything fits; 1920 and 2560 TVs are unchanged. The text
    size options keep working (`[data-tv][data-text-size]`). The coverflow uses
    `--u`, not `rem`, so it does not change.
  - On a wide desktop monitor (`from-wide`, no TV), the desktop header keeps
    its look at 1.5x with `zoom` (like the settings capsule). `zoom`, not
    `transform`, so the header pill grows too and `header-bottom.ts` measures
    the real height.
- **Swapping the landing.** `LandingScreen` toggles `data-tv-landing` on `<html>`.
  `_styles/base/_tv.scss` then locks the page scroll and hides the header. It also
  defines `--u`, the TV ruler: `min(1vw, 1.7778vh)`, so a 16:9 frame always fits.
  The Settings text size multiplies TV text through `--tv-text`.
- **`TvLanding`** handles the remote:
  - the remote moves through the coverflow and opens a section page;
  - "Back" arrives as `Escape` / `Backspace` / `BrowserBack` / `GoBack`, or as key
    code `10009` (Samsung) / `461` (LG). One source for it: `isBackKey` in
    `lib/keyboard.ts`, also used by `useModalFocus` (`lib/dialog/`, for
    `SidePanel`, `SuiteViewer` and `GalleryDetail`). `isTyping` is shared by `SidePanel` and
    `keyboard-scroll.ts`. `Backspace` never counts inside a text field;
  - ▲ on the arc climbs to the bar: "Reservar" and the account
    (`[data-tv-top]`, only on the arc; inside a section ▲ goes back to the
    arc), then the Theme/Settings capsule (`[data-settings-capsule]
    button`). ◀ ▶ walk them as one group, in the order `barControls()`
    builds (not the DOM order: the capsule may come first in the HTML).
    ▼ or Back returns to the arc;
  - inside a section, ▼ ▲ first scroll the text that does not fit
    (`tv-scroll.ts`: boxes marked `[data-tv-scroll]` in `TvSection` and the
    `TvIsland` card; a step is 70% of the visible height; `watchScrollEdges`
    sets `data-more-above` / `data-more-below` for the fade and the ▼
    arrow). ▲ at the top goes back to the arc. At 1920x1080 and 960x540
    (proportional, `--u`), Normal text fits on every page; Grande and Maior
    scroll;
  - the key hint never leaves and is not `aria-hidden` (`data-tv-hint`):
    the first key or touch only quiets it (`data-quiet`, 70%) and 6 s idle
    brings it back (`useIdleHint`). With a side panel open it says
    "▲▼ mover · OK escolher · Voltar fecha". The focused arc card has a
    paper outline with a dark halo, so it shows on any photo.
- **TV chapter data.** `tv-chapters.ts` shows every fact and highlight.
  `freshNote` drops a place's foot note when any part of it repeats a fact
  (the whole value, or only hours the fact already shows). The
  "Informações" items have no text, only facts and the contact note.
- **The remote in the TV booking mode**: `lib/device/useSpatialKeys.ts` +
  `spatial-nav.ts`. Each arrow goes
  to the nearest control in that direction, by position on screen, so no
  neighbour list is written by hand.
  - `nextInDirection` keeps only boxes wholly ahead and scores the
    edge-to-edge gap along the arrow plus twice the side gap (0 when they
    overlap). Centre distances made the small − of the guests "farther"
    than the hold pill, and ▼ skipped it.
  - It listens in the capture phase: `keyboard-scroll.ts` marked ▲ ▼ as used
    before a bubbling listener saw them.
  - It leaves alone whoever owns the arrows (`OWNS_ARROWS`: dialogs,
    listboxes, form fields, or a `preventDefault`), and skips controls that
    are inert, `aria-hidden` or `visibility: hidden` (focus on them would do
    nothing). With no focus, the first arrow focuses `[data-tv-start]`.
  - Callers turn it off while a side panel is open (`enabled = !layer`).
- On the TV, the Settings panel shows only the essentials.

## 3D (planned, not in the code yet)

- The 3D is built in Blender **outside this repo**. Only the exported `.glb`
  comes in, into `public/scenes/`. `.blend` / `.fbx` are git-ignored.
- The site will show the 3D **from inside only** (the lobby interior first).
- The target GLB is a standard glTF:
  - 1 draw call;
  - baked light in the base colour (`KHR_materials_unlit`);
  - Draco geometry and WebP textures.
- The R3F side therefore needs a Draco decoder served by the site, and
  `toneMapped = false`.
- three / @react-three/fiber / drei are **not installed**. Ask before adding them,
  and before re-adding `ambientes-3d/page.tsx`.

## Styles (`app/_styles/`)

**Component styles are CSS Modules.** Every component `.tsx` has a same-name
`.module.scss` beside it. These have none:

- `layout.tsx`;
- the providers (`PanelProvider`, `SettingsProvider`, `AuthProvider`,
  `SmoothScrollProvider`, `ActiveSectionProvider`,
  `CatalogProvider`);
- `LandingScreen`, `BookingScreen`, `BookingDesktop`, `HeaderIcons` (a
  collection of named-export icons, not one component), `SectionLink`,
  `CurtainLink`, `TvRedirect`, `FieldError` and `SceneCanvas`;
- plain `.ts` modules.

A component never borrows another one's module: `AccountTabs` has its own
`AccountTabs.module.scss`, with only the rules it uses. When several modules
repeat the same block, it goes into a partial of mixins next to them, never
into a shared class: `account-views/_account-view.scss` holds what Entrar,
Criar conta, Esqueci a senha and E-mail enviado share, and each module
`@use "../account-view" as *;`.

**Seams** (`base/_seams.scss`): a section with its own background marks itself
`data-seam-fill` (the colour in `--seam-fill`, in its module) and gets a
gradient that starts and ends on the paper; `data-seam-line` makes the 1px top
rule fade at both ends; `data-seam="fade" | "top" | "bottom"` masks a child that
paints a full background. No hard colour change between sections.

Classes are camelCase. SCSS uses nesting that follows the HTML, `&` for states, `$`
variables and mixins with arguments. Each module `@use`s only what it needs.

- **Tokens, not literals.** A full pill radius is `$pill`
  (`tools/_variables.scss`), never `999px`. A width that repeats in media
  queries has a name in `tools/_breakpoints.scss`: `$tablet` (768px),
  `$header-desktop` (880px), `$header-large-text-max` (1023px), `$desktop`
  (1100px; `#{$desktop - 1px}` for the band below), `$narrow-desktop-max`
  (1279px, the narrow computer where the header and the booking capsule get
  tighter) and `$wide` (2560px).
- **Comments in SCSS** are `//`: Sass drops them, so they never reach the
  CSS. Older `/* */` blocks still exist and are fine; a partial of mixins
  uses only `//`, or its notes would repeat in every module that uses it.
- **Animate the compositor.** A transition moves `transform`, `translate`,
  `scale`, `opacity` or colours. A layout property (`width`, `left`,
  `bottom`, `height`, `padding`, `grid-template-rows`) is animated only
  where a transform would change the look: a height that follows its content
  (the `DataCard` and `SuiteDetailsTabs` disclosures), a pill that grows
  with its text (`BookingSteps`), the hold pills' fill (its rounded ends and
  the text inside it must not stretch), the glow line of `SuiteDetailsTabs`,
  the `DetailsPanel` button that rises with the stage arrows, and the
  `MilosClock` dot (a percentage of the line).

```
main.scss                     single entry, imported ONCE from layout.tsx
base/    _index _root _reset _typography _scroll _settings _skip-link _tv
         _seams (soft joins between sections) _theme-switch (the reveal)
tools/   _variables _mixins _breakpoints
```

Any module can `@use "tools/mixins" as *;`, because `next.config.ts` sets
`sassOptions.includePaths: [app/_styles]` (and silences the `legacy-js-api`
deprecation).

The fluid sizes (`fluid()`, `fluid-value()`, `fluid-extra()` in
`tools/_mixins.scss`) measure the screen width (`$fluid-vw: 100vw`).

Font stacks already carry their fallbacks (`--font-title`, `--font-body`,
`--font-mono` in `_root.scss`), so write `font-family: var(--font-body);` with no
extra fallbacks.

- Default fonts: Playfair Display (title), Inter (body), JetBrains Mono (mono).
- Settings can swap them for Cormorant Garamond, Karla, DM Serif Display, DM Sans
  or Atkinson Hyperlegible. These load with `preload: false`.

The optional Live Sass Compiler (dev-container) only builds the **global** sheet,
into the git-ignored `app/_styles/css/`. The app never reads it.

## Conventions

- Components: `PascalCase` folder + `PascalCase.tsx`, **default export**. Plain
  modules: `kebab-case.ts`. Hooks: `useThing.ts`, one per file, named export.
  - A provider exports its context (`PanelContext`); the hook that reads it
    lives in its own file beside it (`PanelProvider/usePanels.ts`,
    `SettingsProvider/useSettings.ts` + `useOptionalSettings.ts`,
    `AuthProvider/useAuth.ts`, `CatalogProvider/useCatalog.ts`). A test
    mocks the hook's file, not the provider's.
  - A route's hooks live in a `*-hooks/` folder beside its `*-layout/`
    (`minhas-reservas/my-bookings-hooks/`, `dados-da-conta/account-data-hooks/`),
    as `header-hooks/` does in the header.
  - A component used by more than one parent lives in the nearest folder they
    share, never inside one parent's `*-utils/` (`PhotoFragment` sits in
    `landing-layout/`, beside `LandingMain`, `LandingFooter` and the
    overlays).
- `"use client"` goes only on a component that needs it (state, effects,
  browser APIs, handlers it creates). A component that only passes props
  through, like `BookingDesktop` and `BookingMobile`, has none: its client
  parent already brings it into the client bundle.
- `page.tsx` / `layout.tsx` are server components. Add `"use client"` only for
  state, effects or browser APIs.
- Routes are the folders of `app/` that have a `page.tsx`. Their UI lives in the
  sibling `*-layout/` folder. Keep `page.tsx` thin.
- Dynamic params are a `Promise` in Next 15 (`await params`).
- An empty `.ts`/`.tsx` is not a module. Never import one, and never leave
  `page.tsx` / `layout.tsx` / `loading.tsx` empty.
- `:hover` styles go inside `@media (hover: hover)`, so touch screens don't keep a
  "stuck" hover.
- A scene that starts hidden or stacked in `absolute`, waiting for GSAP, gets
  a `@include no-js { … }` block (`tools/_mixins.scss`) with a still, readable
  layout. The theme script in `layout.tsx` sets `data-js` on `<html>` before
  the first paint, so the block only applies when JavaScript is off.
- Nothing may blink when switched fast. An enter animation that starts from
  opacity 0 (GSAP `fromTo`, a keyed CSS `animation`) is skipped when the
  previous one has not finished: the new content just appears. Used by the
  Island cards and pins, the Gallery caption and detail arrows, the TV
  section page, the suite viewer tabs and the account views.
- Code comments in this folder are written in Portuguese, explaining the *why*.
  Keep that style. A comment never carries project history: no names, dates,
  issue or review numbers, prototype labels ("opção B", "desenho A"); keep
  only the technical reason. The full rules are in the readability checklist
  below.

## Readability checklist

New code follows this list now. The FRONT 09 children (#71) apply it to the
existing files, one file at a time.

- **Order in a file:** imports, types, constants, helper functions, and the main
  export last (define before use).
  - Inside a component: state, refs and context, derived values, effects,
    handlers, then the JSX.
- **Types:**
  - Every top-level function in a `.ts` file has an explicit return type.
  - Never annotate a local variable that TypeScript already infers.
  - Annotate only where inference is wrong or too wide:
    `useState<T | null>(null)`, `useRef<HTMLElement>(null)`, an empty array,
    `readonly` / `as const`.
- **Comments:**
  - One `/* */` block in Portuguese above every function, type and non-obvious
    constant. It says *why*, not what the next line does. Example:
    [`keyboard.ts`](app/_shared/lib/keyboard.ts).
  - Inside a function body, a `//` comment is for a label for a group
    inside a list, the reason for a browser-bug workaround, or a business
    rule that the code alone does not explain (why a date counts, why a
    case is skipped). Never repeat what the block above already says.
  - In SCSS, `//` (see Styles).
- **Blank lines:** one between top-level declarations and one between the steps
  of a function. Never two in a row.
- **Extract a function** in two cases:
  - two symmetric cases, so each gets its own function, like `userAgentSaysTv()` and
    `keysOnly()` in [`tv-detect.ts`](app/_shared/lib/device/tv-detect.ts);
  - a condition that deserves a name.
- **Touch each file once:**
  - the readability pass of a file goes in one commit;
  - a behaviour change never rides along: it gets its own commit, or its own
    issue.

## Verification

```bash
pnpm typecheck
pnpm test                      # vitest run; exits (in Docker: docker compose exec website pnpm test)
pnpm build                     # must list /, /_not-found, /acomodacoes, /acomodacoes/[codigo], /confirmar-email, /dados-da-conta, /minhas-reservas, /pix, /redefinir-senha
```

To test the Docker `production` image (`output: "standalone"`):

1. copy `.next/static` and `public/` next to `.next/standalone/server.js`;
2. run `node server.js`.

That is exactly what `docker/Dockerfile.frontend` does. Then check that `/` answers
200 and `/ambientes-3d` answers 404.

For UI changes, check phone, tablet, desktop and TV (`#tv`), in light and dark,
with text size Normal / Large / Larger. The page must never scroll horizontally.

## When editing

- Changing a port or version → also update `docker/.env.example`, compose,
  `Dockerfile.frontend`, the devcontainer, and the docker READMEs.
- Folder or route changes → update the tree in `README.md` **and**
  `README.pt-BR.md`, and the *Layout* section here.
- Keep `README.md` and `README.pt-BR.md` in sync.
