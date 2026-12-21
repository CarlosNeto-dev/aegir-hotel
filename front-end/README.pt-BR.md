<p align="center">
  <a href="../README.pt-BR.md">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../front-end/public/brand/logo-dark.svg">
      <img alt="Aegir" src="../front-end/public/brand/logo-light.svg" width="140">
    </picture>
  </a>
</p>

<h1 align="center">O front-end</h1>

<p align="center"><em>Por trás das paredes do Aegir: cada cômodo por onde o hóspede passa.</em></p>

<p align="center"><a href="../README.pt-BR.md">Aegir</a> · <a href="README.md">English</a> · <strong>Português</strong></p>

<p align="center">
  <img alt="Next.js 15.5" src="https://img.shields.io/badge/Next.js-15.5-171614?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-171614?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-171614?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Sass 1.80+" src="https://img.shields.io/badge/Sass-1.80%2B-171614?style=flat-square&logo=sass&logoColor=white">
  <img alt="GSAP 3" src="https://img.shields.io/badge/GSAP-3-171614?style=flat-square&logo=greensock&logoColor=white">
</p>

Esta pasta é o site inteiro. Dentro do container ela é montada em `/app`
(veja [`docker/`](../docker/README.pt-BR.md)), então o que você edita aqui é o que roda.

### O que mora aqui

| O que o hóspede vê | Onde é construído |
|--------------------|-------------------|
| A landing: Abertura, Percurso, Onde dormir, Sol a sol, A ilha e Galeria, um índice lateral no computador, uma barra de progresso no celular e no tablet, e um rodapé (Simples, Hélice ou Concha) escolhido nos Ajustes | `app/(landing)/landing-layout/` |
| A TV: um coverflow curvo no controle remoto, com a reserva dentro dele (numa TV, ou com `#tv` no fim do endereço) | `app/(landing)/landing-tv/` |
| O catálogo e a página da suíte (`/acomodacoes`, `/acomodacoes/<codigo>`), numa versão de computador e outra de celular, com segurar para reservar | `app/acomodacoes/` |
| As estadias do hóspede (`/minhas-reservas`): a próxima estadia como capa, bilhetes, cancelar segurando um botão até 72 h antes do check-in, PIX | `app/minhas-reservas/` |
| A conta (`/dados-da-conta`): nome, e-mail (confirmado em `/confirmar-email`), senha, excluir a conta | `app/dados-da-conta/` |
| As páginas que os e-mails e o código PIX abrem: `/redefinir-senha`, `/confirmar-email`, `/pix` | as pastas das rotas |
| O header por rota, os painéis de Ajustes e de Conta, a cortina entre as páginas, o cliente da API | `app/_shared/` |

Entrar, criar conta, recuperar a senha e renovar a sessão usam a API.
`/ambientes-3d` fica desligada até as cenas 3D existirem. O estado de cada
verificação está em [Estado atual](#estado-atual).

---

## Estrutura de pastas

Tudo fica em `app/`. Pastas que começam com `_` são **privadas** (nunca viram rota),
e `(nome)` é um **grupo de rotas** (não entra na URL). **Só as pastas que viram um
segmento de URL são em português**; todo o resto é em **inglês**.

```
front-end/
├── package.json · pnpm-workspace.yaml · next.config.ts · tsconfig.json
├── public/
│   ├── photos/ (+ thumbs/)              # fotos do hotel e da ilha em .webp (e miniaturas)
│   ├── photos-hd/                       # versões de 3840 px das fotos do hotel (página da suíte)
│   ├── videos/settings/                 # vídeos de demonstração dos Ajustes (.webm + .mp4)
│   ├── brand/                           # o logo (hipocampo + AEGIR), claro e escuro, usado pelo README da raiz
│   └── scenes/                          # reservada para os .glb das cenas 3D (vazia por enquanto)
└── app/
    ├── layout.tsx                       # raiz: fontes, <html lang="pt-BR">, scripts de tema + Ajustes, providers
    ├── favicon.ico · apple-icon.png · icon.svg  # o ícone do site (um hipocampo), lido pelo Next sozinho
    ├── not-found.tsx · error.tsx        # a página 404 e a de erro (cartão StatusPage), fora da busca
    ├── (landing)/                       # landing  →  /
    │   ├── page.tsx · page.module.scss   # SiteLoader + LandingScreen (landing normal ou da TV)
    │   ├── landing-layout/
    │   │   ├── LandingMain/             #   sections/ (Opening + Journey, Suites, Compare, Day, Island:
    │   │   │                            #   mapa de Milos, Gallery: pilha de cópias + GalleryDetail/) · main-utils/ · main-hooks/ · aside/
    │   │   ├── LandingFooter/           #   FooterFragments/ (hélice · concha) · footer-utils/
    │   │   ├── overlays/                #   ProgressBar/ · ScrollCue/ ("Role para baixo") · SuiteViewer/ (fotos + detalhes)
    │   │   ├── LandingScreen/           #   escolhe a landing normal ou a da TV
    │   │   └── PhotoFragment/           #   uma foto em fragmentos (seções, rodapé, SuiteViewer)
    │   └── landing-tv/                  # a landing da TV: TvLanding/ · TvArc/ · TvSection/ · TvIsland/ · IslandMini/
    │                                    #   TvBooking/ · TvBookingPanel/ (o modo reserva, "Sua reserva")
    │                                    #   tv-chapters · tv-scroll (▼ ▲ rolam o texto que não cabe)
    ├── ambientes-3d/                    # desligada (sem page.tsx) — esqueleto da rota 3D
    ├── acomodacoes/                     # /acomodacoes (o catálogo da API: suíte em foco + trilho de fotos)
    │   ├── accommodations-layout/       #   AccommodationsMain/ · SuiteFeature/ · SuiteText/ · SuiteRail/ · TvRedirect/ · accommodations-utils
    │   └── [codigo]/                    #   /acomodacoes/<codigo>: a página da suíte
    │       ├── booking-layout/          #     BookingMain/ (estado) · BookingScreen/ (escolhe celular ou computador) · BookingDesktop/
    │       │                            #     BookingCapsule/ · BookingSkeleton/
    │       └── booking-mobile/          #     BookingMobile/ · SuiteThumbs/ · DetailsPanel/ · SuiteDetailsTabs/
    ├── confirmar-email/                 # /confirmar-email (o link da troca de e-mail: confirma o novo, via API)
    ├── dados-da-conta/                  # /dados-da-conta (troca do nome, do e-mail e da senha, exclusão da conta, via API)
    │   ├── account-data-layout/         #   AccountDataMain/ · DataCard/ · DataField/ · NameCard/ · EmailCard/ · PasswordCard/ · DeleteCard/ …
    │   └── account-data-hooks/          #   useCardKeys (as teclas do controle nos cartões)
    ├── minhas-reservas/                 # /minhas-reservas (as reservas do hóspede, vindas da API)
    │   ├── my-bookings-layout/          #   MyBookingsMain/ · NextStayCover/ · BookingTicket/ · BookingGroup/ · CancelledList/
    │   │                                #   MyBookingsTv/ · TvPostcard/ (TV) · BookingsEmpty/ · PixPanel/ · cancel-deadline · my-bookings-utils
    │   └── my-bookings-hooks/           #   useCancelFlow · usePixFlow
    ├── pix/                             # /pix (o link do PIX: confirma o pagamento, via API)
    ├── redefinir-senha/                 # /redefinir-senha (redefinição via API)
    ├── _shared/                         # compartilhado por todas as rotas
    │   ├── site-header/                 #   SiteHeaderLayout/ · SiteHeaderMobile/ · SiteHeaderMobileAccount/ · SiteHeaderDesktop/
    │   │                                #   SiteHeaderTv/ · SiteHeaderBooking/ · ActiveSectionProvider/ · header-hooks/ · header-utils/
    │   ├── catalog/                     #   CatalogProvider/ (uma busca do catálogo por tela, + useCatalog) · CatalogStatus/ · FactList/ · catalog-shards
    │   ├── booking/                     #   a estadia, da página da suíte e do modo reserva da TV: BookingStage/ · SuiteDrawers/ · SuiteFacts/
    │   │                                #   SuiteChooser/ · DatePopover/ · GuestStepper/ · BookingTab/ · HoldButton/ · PanelContent/
    │   │                                #   booking-hooks/ (useBookingState) · booking-utils/ (booking-view, suite-sections, booking-state, booking-dates, next-stay…)
    │   ├── forms/                       #   AccountField/ · FeedbackButton/ · RevealButton/ · FieldError/ · account-rules · form-feedback
    │   ├── status-page/                 #   StatusPage/ (o cartão da 404 e da página de erro)
    │   ├── text/                        #   VanishText/ (texto que entra e sai letra por letra ou palavra por palavra)
    │   ├── hold/                        #   hold-machine (a máquina única do segurar) · DangerHoldButton/ (segurar para confirmar: excluir a conta, cancelar uma reserva)
    │   ├── panels/                      #   PanelProvider/ · SidePanel/ · settings-panel/ (também guardados na conta, quando logado) · account-panel/
    │   ├── settings-capsule/            #   cápsula fixa de Tema + Ajustes
    │   ├── smooth-scroll/               #   SmoothScrollProvider (Lenis + ScrollTrigger) · keyboard-scroll
    │   ├── auth/                        #   AuthProvider/ (sessão vinda da API) · GuestAvatar/ · ProfileIcon/ · perfil (frase, capa, foto)
    │   ├── overlays/                    #   SectionCurtain/ · CurtainLink/ (link de página pela cortina) · CustomCursor/ · TouchEffect/ · SiteLoader/ (tela de carregamento)
    │   └── lib/                         #   gsap · motion · scroll-frame · section-nav · header-bottom · pages · dates · two-digits
    │                                    #   link-token + useLinkToken (o #token= de um link do e-mail) · device/header-cut + usePhoneHeader
    │                                    #   keyboard · device/ (pointer-kind, usePointerKind, useTvMode, tv-detect, tv-script…,
    │                                    #   spatial-nav + useSpatialKeys: as setas do controle · useIdleHint: a dica das teclas da TV)
    │                                    #   dialog/ (useModalFocus: resto inerte, Tab preso, Esc, foco de volta)
    │                                    #   data/ (places, suite-details, place-notes, photos, day-moments, hotel-info, island…)
    │                                    #   api/ (client.ts, schema.d.ts · endpoints/accommodations, auth, appearance, bookings, payments, preferences · hooks/useAccommodationTypes, useBookings, useNextBooking, useRecentBookings, useRefreshOnReturn)
    └── _styles/                         # SÓ SCSS GLOBAL: main.scss · base/ · tools/
```

Alguns arquivos ainda estão vazios de propósito (trabalho futuro):
`_shared/lib/api/core/types.ts`, `_shared/lib/api/endpoints/chat.ts`,
`account-utils/social-items.ts`, `redefinir-senha/page.module.scss` e os
componentes de `ambientes-3d`.

### Regras de estrutura

1. **Rotas são as pastas de `app/` que têm um `page.tsx`.** Mantenha-o enxuto e
   importe a interface da pasta irmã `*-layout` (ex.: `landing-layout/LandingMain`).
   Interface compartilhada que não pertence a uma única rota vai em `_shared/`.
2. **Idioma.** Só as pastas que viram segmento de URL são em português (minúsculas,
   com hífen, sem acento). Todo o resto — pastas, arquivos, funções, props, classes
   SCSS — é em inglês. O texto na tela e os comentários do código são em português.
3. **Uma pasta por componente**, com `Nome.tsx` + `Nome.module.scss`. Estes não
   têm `.module.scss`:
   - `layout.tsx`;
   - os providers (`PanelProvider`, `SettingsProvider`, `AuthProvider`,
     `SmoothScrollProvider`, `ActiveSectionProvider`,
     `CatalogProvider`);
   - `LandingScreen`, `BookingScreen`, `BookingDesktop`, `HeaderIcons` (uma
     coleção de ícones), `SectionLink`, `CurtainLink`, `TvRedirect`, `FieldError`
     e `SceneCanvas`;
   - os módulos `.ts` simples.
4. **Um lugar para cada fato.**
   - Lugares e fotos: `lib/data/places.ts`.
   - O que a API não manda de cada tipo de acomodação (fotos extras, planta,
     unidades): `suite-details.ts`, pelo `codigo` da API. Nome, capacidade,
     foto principal e descrição vivem só na API.
   - Totais do hotel (chaves, categorias): o texto não escreve nenhum, e nunca
     um fixo.
   - Galeria: `photos.ts` (sem filtros; a pilha e o detalhe leem daqui).
   - "Sol a sol": `day-moments.ts`.
   - Endereço, contato, horários e políticas: `hotel-info.ts` (também o fuso
     do hotel, `HOTEL_ZONE`, e a hora do check-in, `CHECK_IN_HOUR`).
   - Dias do calendário e a contagem ("Hoje", "Amanhã", "Em N dias"):
     `lib/dates.ts`; "07": `lib/two-digits.ts`; plurais: `plural()` em
     `number-words.ts`.
   - A nota curta de cada lugar e de cada suíte: `place-notes.ts`.
   - "A ilha" (Milos): `island.ts`.
   - Itens do menu: `header-items.ts`.
   - Caminhos das páginas e o botão "Reservar": `pages.ts`.
   - Tipos de acomodação e diárias: o catálogo da API
     (`useAccommodationTypes()`), em `/acomodacoes`, nas seções Suítes e
     Comparação da landing, no rodapé e na TV (uma busca só para a landing
     inteira, no `CatalogProvider`; em `/acomodacoes` ele fica no layout
     raiz, dividido com as etapas do header). Todo "Reservar" leva a `/acomodacoes`
     (`CTA` em `pages.ts`), e o endereço da página de cada suíte vem de
     `suitePage(code)` no mesmo arquivo.
   - "Fotos e detalhes" (Suítes e Comparação) abre o visualizador da suíte
     (`overlays/SuiteViewer/`) com esses mesmos dados. As fotos extras, a
     planta e a tecnologia de cada tipo vêm de `suite-details.ts`.
   - A landing da TV lê esses mesmos dados.
5. **`_shared/lib/api/` é o único lugar que conversa com o backend.** Use o
   `client` de `core/client.ts`; componentes nunca chamam `fetch` direto.
6. **`_styles/` é só global e pequena.** Ela guarda o reset, as variáveis do
   `:root`, a tipografia, os Ajustes (`_settings.scss`), a landing da TV
   (`_tv.scss`) e `tools/` (variáveis, mixins, breakpoints).
7. **Alias de caminho:** `@/` → a raiz de `front-end/`.
8. **Server components por padrão.** Use `"use client"` só onde precisar de estado,
   efeitos ou APIs do navegador.
9. **Nada de `page.tsx` / `layout.tsx` / `loading.tsx` vazio.** Um arquivo vazio
   *não é um módulo* e quebra o `next build`.

---

## Landing da TV

- **Quando aparece.** O `LandingScreen` decide qual landing mostrar. Na TV
  (detectada por `lib/device/tv-detect.ts` pelo user agent, ou por só existirem as
  setas do controle), ou com `#tv` no fim do endereço, a página comprida dá
  lugar ao `TvLanding`, um coverflow curvo das seções.
- **Sem troca visível.** O servidor sempre desenha a landing normal. A troca
  acontece por baixo da tela de carregamento, então ninguém a vê. Ela é
  decidida uma vez, ao carregar; depois, só pôr ou tirar o `#tv` muda isso.
- **O que a página da TV faz.** Ela marca `<html data-tv-landing>`, e o `_tv.scss`
  trava a rolagem da página e esconde o header.
- **Estilo de TV em toda página.** Um script pequeno no `<head>`
  (`lib/device/tv-script.ts`) marca `<html data-tv>` antes da primeira pintura, na TV
  ou com `#tv`. O header e os painéis seguem essa marca, e não a largura da
  tela, então um monitor de 2560 px continua com o header de computador. Na TV,
  o tamanho deles também segue a tela: uma TV que informa 960 px mostra o
  mesmo header de uma de 1920 px, na metade do tamanho.
- **O controle.** As setas andam entre as seções, e o "Voltar" funciona com os
  controles da Samsung e da LG. O ▲ no arco chega ao "Reservar", à conta e à
  cápsula de Tema/Ajustes. Dentro de uma seção, ▼ ▲ rolam o texto que não cabe
  (`tv-scroll.ts`): na TV nenhum texto é cortado nem termina em reticências. A
  dica das teclas some na primeira tecla e volta depois de 6 s parado
  (`useIdleHint`).
- **A chave "Modo TV"** (Ajustes, seção "Tela") é só para teste. Ela aparece
  em `/`, em `/acomodacoes` e na página da suíte, e nunca no build de
  produção. O `#tv` funciona em toda página.
- **A reserva na TV.** Ela acontece dentro da landing da TV, sem trocar de
  rota: o "Reservar" abre "Onde dormir", e o OK numa suíte abre o modo
  reserva (`landing-tv/TvBooking/`). Lá cada seta leva ao controle mais perto
  naquela direção (`lib/device/useSpatialKeys.ts` + `spatial-nav.ts`), o
  calendário abre dentro do painel "Sua reserva", e o Voltar fecha o que está
  aberto antes de sair. Na TV, `/acomodacoes` e a página da suíte só passam
  para ele (`TvRedirect` + `lib/device/tv-booking-request.ts`).

---

## SCSS

- **Global:** `app/_styles/main.scss`, importado **uma vez** em `app/layout.tsx`.
- **Com escopo:** `Coisa.module.scss` ao lado de `Coisa.tsx`
  (`import styles from "./Coisa.module.scss"`, classes em camelCase). Use aninhamento
  que segue o HTML, `&` para estados, variáveis `$` e mixins com argumentos.
- **Ferramentas:** qualquer módulo pode escrever `@use "tools/mixins" as *;`, porque
  o `next.config.ts` define `sassOptions.includePaths: [app/_styles]`.
- **Fontes:** `--font-title`, `--font-body` e `--font-mono` já trazem suas
  alternativas; basta escrever `font-family: var(--font-body);`. Os Ajustes trocam
  essas três variáveis (`data-font` em `_settings.scss`).
- **Hover:** vai dentro de `@media (hover: hover)`, para telas de toque não ficarem
  com um hover "preso".
- **Live Sass Compiler:** o compilador do dev-container é **opcional**. Ele só gera
  a folha global em `app/_styles/css/` (ignorada pelo git). A aplicação nunca a lê.

---

## Rodando

```bash
cd ../docker
docker compose up --build
```

Para usar a API real em desenvolvimento, suba primeiro o backend na porta `8000` e
depois o site. O Next encaminha `/api/*` para `API_URL` (padrão
`http://localhost:8000`; no Docker, `http://host.docker.internal:8000`). Isso
acontece só no `pnpm dev`, nunca no build de produção. O `AUTH_ORIGIN` do backend
deve ser `http://localhost:5173`.

Scripts (`package.json`):

| Script | Comando | Observação |
|--------|---------|------------|
| `pnpm dev` | `next dev` | as flags são `-p/--port` e `-H/--hostname` — **não** `--host` |
| `pnpm build` | `next build` | gera `.next/standalone` (`output: "standalone"`) |
| `pnpm start` | `next start` | serve o build (com standalone, o Next recomenda `node .next/standalone/server.js`) |
| `pnpm typecheck` | `tsc --noEmit` | confere os tipos sem gerar arquivos (inclusive os testes) |
| `pnpm test` | `vitest run` | roda todos os testes uma vez e termina |
| `pnpm test:watch` | `vitest` | roda os testes de novo a cada arquivo salvo |
| `pnpm api:types` | `openapi-typescript http://localhost:5173/api/openapi.json -o app/_shared/lib/api/core/schema.d.ts` | regenera os tipos da API; precisa do backend e do `pnpm dev` no ar |

No Docker, rode com `docker compose exec website pnpm test`. Cada teste fica ao
lado do arquivo que ele testa (`foo.ts` + `foo.test.ts`).

Os tipos da API (`schema.d.ts`) são gerados do OpenAPI do backend e ficam no
git. Quando o contrato do backend mudar, suba os dois servidores e rode
`docker compose exec website pnpm api:types` (ou `pnpm api:types` em `front-end/`
sem Docker), e faça commit do arquivo. Para chamar a API, use o `client` tipado de
`app/_shared/lib/api/core/client.ts` pelos wrappers em `app/_shared/lib/api/endpoints/`
e pelos hooks em `app/_shared/lib/api/hooks/`, nunca um `fetch` direto.

Não há script de `lint`. O ESLint não está instalado, e o `next lint` está
obsoleto no Next 15.5.

---

## Estado atual

| Verificação | Última vez | Resultado |
|-------------|------------|-----------|
| `pnpm typecheck` | 2026-12-08 | OK (inclusive os testes) |
| `pnpm test` | 2026-12-08 | 1493 testes em 169 arquivos |
| `pnpm build` | 2026-12-08 | rotas `/`, `/_not-found`, `/acomodacoes`, `/acomodacoes/[codigo]`, `/confirmar-email`, `/dados-da-conta`, `/minhas-reservas`, `/pix`, `/redefinir-senha` |
| Servidor standalone (`node server.js`, igual ao estágio `production` do Docker) | 2026-11-14 | `/` 200 · `/ambientes-3d` 404 |
| Hot reload no Docker | 2026-11-13 | `WATCHPACK_POLLING=true` no compose |
| Proxy `/api` em desenvolvimento | 2026-11-29 | `/api/health` responde o `{"status":"ok"}` do backend; o `next build` não tem rewrites |
| Tela de carregamento: sem erro de hidratação, movimento reduzido, sem JavaScript | 2026-11-15 | OK |
| Landing no celular, tablet, computador e TV, claro/escuro, texto Normal/Grande/Maior | 2026-11-14 | sem rolagem horizontal da página (a comparação de suítes rola dentro de si no celular, de propósito) |

A tela de carregamento aparece em **toda visita e em toda atualização**. Ela não
aparece de novo quando você volta para `/` por um link interno.

**Instalado:** Next 15.5, React 19, Sass, TypeScript 5, GSAP 3 + @gsap/react 2
(ScrollTrigger), Lenis 1 e openapi-fetch 0.17 (o cliente da API). Para
desenvolvimento: openapi-typescript 7 (tipos da API), Vitest 5, jsdom e Testing
Library.

**Não instalado** (adicionar quando precisar, perguntando antes):
react-three-fiber / three / drei, ESLint, Prettier, Stylelint.

---

## Convenções

- **Componentes:** `PascalCase.tsx`, export default. Módulos simples
  (`header-items.ts`, `photos.ts`): `kebab-case.ts`.
- **Hooks:** `useCoisa.ts`, um hook por arquivo.
- **Estilos:** `Coisa.module.scss` ao lado do componente; globais só em `app/_styles/`.
- **Imports:** um arquivo de outra pasta sempre vem pelo `@/` e pelo caminho
  inteiro (`@/app/…`), nunca por `../`. O `./` é só para a mesma pasta (o
  `.module.scss` do próprio componente, o arquivo que um teste testa).
  A exceção são os arquivos que o `next.config.ts` importa (`photo-quality.ts`,
  `data/photo-paths.ts`): eles usam caminho relativo, porque o Next carrega a
  config com um `require` simples, que não entende o `@/`.
- **Fotos:** sempre passam por `photoSrc()` / `thumbSrc()` de `places.ts`, nunca por
  um caminho escrito à mão. A única exceção é o `foto_url` da API (em `/acomodacoes`,
  na landing e na TV), que é usado como vem.
- **Legibilidade:** dentro do arquivo: imports, tipos, constantes, helpers e o export principal
  por último. Tipos de retorno explícitos nas funções de topo dos arquivos `.ts`. Comentários em
  português, um bloco `/* */` acima de cada função, dizendo o porquê. Uma passada de legibilidade
  e uma mudança de comportamento nunca dividem um commit.

---

## Documentação relacionada

[Aegir](../README.pt-BR.md) ·
[Fluxo de contribuição](../.github/CONTRIBUTING.pt-BR.md) ·
[docker/](../docker/README.pt-BR.md) ·
[.devcontainer/](../.devcontainer/README.pt-BR.md) ·
[English](README.md)
