<p align="center">
  <a href="../README.md">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../front-end/public/brand/logo-dark.svg">
      <img alt="Aegir" src="../front-end/public/brand/logo-light.svg" width="140">
    </picture>
  </a>
</p>

<h1 align="center">The foundations</h1>

<p align="center"><em>Behind the walls of Aegir: the containers in <code>docker/</code>.</em></p>

<p align="center"><a href="../README.md">Aegir</a> · <strong>English</strong> · <a href="README.pt-BR.md">Português</a></p>

<p align="center">
  <img alt="Node 24 bookworm-slim" src="https://img.shields.io/badge/Node-24%20bookworm--slim-171614?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Compose v2" src="https://img.shields.io/badge/Compose-v2-171614?style=flat-square&logo=docker&logoColor=white">
  <img alt="Next.js standalone" src="https://img.shields.io/badge/Next.js-standalone-171614?style=flat-square&logo=nextdotjs&logoColor=white">
</p>

The containers the whole site stands on: the front end only. The back-end
runs from [its own repository](https://github.com/vinicius507/iesp-analise-e-projeto-de-sistemas).

> The quick start lives in the root [`README.md`](../README.md), under "Run it
> on your machine". This page covers the container internals.

| File | Role |
|------|------|
| `Dockerfile.frontend` | multi-stage image: `base → debugger → build → production` |
| `docker-compose.yml` | the `website` service |
| `.env.example` | the only place to change ports and versions; copy it to `.env` |
| `.env` *(local, git-ignored)* | your copy of `.env.example`, read by Compose |
| `docker-compose.override.yml` *(local, git-ignored, optional)* | NVIDIA GPU passthrough — see [GPU override](#gpu-override-optional) |

The build **context is the repo root** (`context: ..` in Compose), so the single
`.dockerignore` lives there. Run Compose commands from `docker/`, or pass
`-f docker/docker-compose.yml`.

---

## The multi-stage image

```bash
docker build -f docker/Dockerfile.frontend --target debugger  -t aegir-web:dev  .   # from repo root
docker build -f docker/Dockerfile.frontend --target production -t aegir-web:prod .
```

| Stage | From | Contains | Shipped? |
|-------|------|----------|----------|
| `base` | `node:24-bookworm-slim` | the Node runtime + Corepack-enabled `pnpm` + `WORKDIR /app` — the one place the Node version is set | no |
| `debugger` | `base` | `base` + `git`, `curl`, `wget`, `procps`, `ca-certificates` | dev |
| `build` | `base` | `pnpm install` + `pnpm run build` → `/app/.next` (standalone output) | no |
| `production` | `node:24-bookworm-slim` | **only** the standalone Next.js server (`server.js`) + `.next/static` + `public/`, run as `node` on port `3000`; only `.next/cache` (the resized photos of `next/image`) is writable | yes |

- **`debugger`** is what Compose and the dev-container use. It is all Compose
  needs day to day.
- **`build` / `production`** compile the app (`pnpm install` + `next build`).
  They need network access the first time, because `next/font` downloads the
  Google fonts during the build.
- **CI does not use these images.** `release.yml` runs on a plain Ubuntu runner
  with `setup-node`.
- **pnpm comes via Corepack.** Its version is pinned by `"packageManager"` in
  `front-end/package.json`, not in the image. pnpm 12 refuses to finish an install
  while a dependency has an undecided build script, so each one is listed in
  `front-end/pnpm-workspace.yaml` (`allowBuilds`). Change it with
  `pnpm approve-builds <pkg>`.

---

## How the service is wired

Shared config is defined once as YAML anchors (`x-frontend-build`,
`x-frontend-service`, `x-frontend-healthcheck`) and merged with `<<:`. There is only
one service, `website`. The tests run inside it with
`docker compose exec website pnpm test`. There is no separate `tests` service on
purpose: it would share the same `node_modules`, and two installs at once break
it.

| | `website` |
|-|-----------|
| container | `aegir-website` |
| command | `pnpm install && pnpm run dev -H 0.0.0.0 -p 5173` |
| runs as | `node` (uid 1000) |
| volume | `../front-end → /app` **only** |
| ports | `5173` |
| healthcheck | `fetch` of the dev server (any HTTP answer = up; 120 s start period) |
| restart | `unless-stopped` |
| backend (dev) | `API_URL` = `${API_URL:-http://host.docker.internal:8000}`: where `/api/*` is forwarded (the backend runs on the host, from its own repo; `localhost` here would be the container). `extra_hosts` maps `host.docker.internal`, which Linux Docker Engine does not define by itself |

- **`pnpm install` in the command.** Dependencies install into the bind-mounted
  `front-end/` on every start. No lock file is committed
  (`front-end/pnpm-lock.yaml` is git-ignored): pnpm resolves from `package.json`
  and writes the lock into the bind mount on each run.
- **`user: "node"`.** The shared anchor pins the service to the image's
  unprivileged user, the same identity the dev-container uses
  (`remoteUser: node`).
  - Without it, `docker compose up` writes a **root-owned** `node_modules`.
  - A later "Reopen in Container" (running as `node`) cannot modify it, and you
    get `EACCES` on `node_modules`.
  - If you already hit that, wipe it once:
    `docker compose run --rm -u 0 website rm -rf node_modules`.
- **No named volumes.** `node_modules` lives in the bind mount
  (`front-end/node_modules`), so `docker compose down -v` removes nothing extra.

---

## Hot-reload workflow (verified end-to-end)

```bash
cd docker && docker compose -f docker-compose.yml up -d --build
docker compose logs -f website        # wait for "Ready in …"
```

| Edit | Result (verified 2026-11-13) |
|------|-------------------------------|
| `front-end/app/**/*.tsx` | `✓ Compiled / in …`, page refreshed, React state kept |
| `.scss` / `.module.scss` | `✓ Compiled in …`, style re-injected, no full reload |
| `front-end/next.config.ts` | `⚠ Found a change in next.config.ts. Restarting the server to apply the changes…` — Next restarts itself |

Hot reload across the bind mount needs polling. It is set with an env var (not a
config file) in `docker-compose.yml`:

```yaml
environment:
  WATCHPACK_POLLING: "true"
```

```bash
docker compose down
```

---

## GPU override (optional)

`docker-compose.override.yml` is a **local, git-ignored** file. It adds NVIDIA GPU
access to `website`, for later hardware-accelerated WebGL / react-three-fiber work
and headless Blender renders.

| Command | What runs |
|---------|-----------|
| `docker compose up` | `docker-compose.yml` **+ the override**, when the file exists (GPU on) |
| `docker compose -f docker-compose.yml up` | the base file only (no GPU) |

The GPU path needs:

- the NVIDIA driver on the host;
- the NVIDIA Container Toolkit;
- on Docker Desktop, the GPU enabled for the WSL2 backend.

Check it inside the container with `nvidia-smi`. On a machine without these, use
`-f docker-compose.yml` (or rename the file). The dev-container only lists
`docker-compose.yml`, so it never gets the GPU.

---

## Troubleshooting

| Symptom | Cause / fix |
|---------|-------------|
| Edits don't hot-reload | (1) the editor never saved to disk — the dev-container needs `files.autoSave` (set to `onFocusChange` in `.devcontainer/frontend/devcontainer.json`); (2) `WATCHPACK_POLLING=true` is missing from the `website` service's `environment` in `docker-compose.yml`; (3) you edited a file outside `front-end/` (only `front-end/` is mounted); (4) an import whose casing differs from the file name — not verified for Next, but worth checking first if you suspect it |
| Port already allocated | change the value in `docker/.env` and run `docker compose up` again |
| `ERR_PNPM_IGNORED_BUILDS` | a dependency has an undecided build script — `pnpm approve-builds <pkg>` (or `!<pkg>` to deny) writes it to `front-end/pnpm-workspace.yaml` |
| Stale `node_modules` after changing deps | `docker compose run --rm website rm -rf node_modules`, then `up` (it reinstalls) |
| `docker/.env` mentions Vite or `TEST_UI_PORT` | the local `.env` is older than `.env.example` — run `cp .env.example .env` again |
| `/api/*` answers 500 (`ECONNREFUSED`) | the backend is not running on port `8000` of the host — start it first (its own repo). On Linux, the backend must also listen beyond `127.0.0.1` to be reached through `host-gateway` (not verified) |
| `could not select device driver "nvidia"` | the GPU override is being merged on a machine without the NVIDIA toolkit — use `docker compose -f docker-compose.yml up` |

---

## Related docs

[Aegir](../README.md) ·
[front-end/](../front-end/README.md) ·
[Contribution workflow](../.github/CONTRIBUTING.md) ·
[.devcontainer/](../.devcontainer/README.md) ·
[CLAUDE.md](CLAUDE.md) ·
[Português](README.pt-BR.md)
