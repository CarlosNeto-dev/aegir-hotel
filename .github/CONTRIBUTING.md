<p align="center">
  <a href="../README.md">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../front-end/public/brand/logo-dark.svg">
      <img alt="Aegir" src="../front-end/public/brand/logo-light.svg" width="140">
    </picture>
  </a>
</p>

<h1 align="center">Building Aegir</h1>

<p align="center"><em>How the work on Aegir is planned, reviewed and released.</em></p>

<p align="center"><a href="../README.md">Aegir</a> · <strong>English</strong> · <a href="CONTRIBUTING.pt-BR.md">Português</a></p>

<p align="center">
  <img alt="CI on tags" src="https://img.shields.io/badge/CI-on%20tags-171614?style=flat-square&logo=githubactions&logoColor=white">
  <img alt="reviews CODEOWNERS" src="https://img.shields.io/badge/reviews-CODEOWNERS-171614?style=flat-square&logo=github&logoColor=white">
  <img alt="issues forms only" src="https://img.shields.io/badge/issues-forms%20only-171614?style=flat-square&logo=github&logoColor=white">
  <img alt="versions SemVer" src="https://img.shields.io/badge/versions-SemVer-171614?style=flat-square">
</p>

The **single source of truth for the contribution workflow**: dev environment,
branches, issues, pull requests, versioning and releases. The project overview is
in the root [`README.md`](../README.md).

> _Workflow diagrams are temporarily removed and will be re-added here._

---

## What's in `.github/`

| Path | Purpose |
|------|---------|
| [`CODEOWNERS`](CODEOWNERS) | required reviewers per path — a 5-person roster (placeholders; replace with real handles) |
| [`ISSUE_TEMPLATE/`](ISSUE_TEMPLATE) | structured issue **forms** — `bug_report`, `feature_request`, `task`; `config.yml` disables blank issues |
| [`PULL_REQUEST_TEMPLATE.md`](PULL_REQUEST_TEMPLATE.md) | the checklist every PR must complete |
| [`workflows/release.yml`](workflows/release.yml) | the **only** CI workflow — runs on a `v*.*.*` tag, never on branches or PRs |

---

## 1 · Set up your environment

The **only** supported workflow is the dev-container.

```bash
# 1. fork on GitHub, then:
git clone https://github.com/<you>/aegir-hotel.git
cd aegir-hotel
git remote add upstream https://github.com/CarlosNeto-dev/aegir-hotel.git

# 2. open the editor from the terminal
cursor .            # or:  code .

# 3. in the editor:  Ctrl/Cmd + Shift + P
#    → "Dev Containers: Reopen in Container"
#    → pick  .devcontainer/frontend
```

<!-- diagram (flowchart) removed on request — to be re-added later -->

The container is the same one `docker compose` runs, so what you see is what CI
and production get. See [`../docker/README.md`](../docker/README.md) and
[`../.devcontainer/README.md`](../.devcontainer/README.md).

---

## 2 · Branches

`main` = production (tagged). `develop` = integration. Everything else branches
off `develop` and merges back into it.

| Branch | Purpose | Branches from | Merges into | Protected |
|--------|---------|---------------|-------------|-----------|
| `main` | production; every commit is releasable and tagged | — | — | yes |
| `develop` | integration of finished work | `main` | `main` (via a release PR) | yes |
| `feature/<slug>` | one issue's feature work | `develop` | `develop` | — |
| `fix/<slug>` | non-urgent bug fix | `develop` | `develop` | — |
| `chore/<slug>` | tooling / deps / docs | `develop` | `develop` | — |
| `release/v<x.y.z>` | final testing of a version: only fixes and docs, nothing new | `develop` | `main` (tag), then back into `develop` | — |
| `hotfix/<slug>` | urgent fix to a released version | `main` | `main` **and** `develop` | — |

<!-- diagram (gitGraph) removed on request — to be re-added later -->

- Real branch names carry the issue (`feature/1234-lobby-scene`); `fix/*` and
  `hotfix/*` follow the same shape as the table above.
- Keep branches short-lived. Rebase on `develop` before opening the PR.
- One issue leads to one branch leads to one PR.
- Delete the branch once its PR is merged. The commits and the PR stay in the
  history; only the label goes away.
- **Production** is the latest `v*.*.*` tag on `main`. Until the first tag exists
  there is nothing to hotfix: bugs go on `fix/*`.
- `main` and `develop` are protected by a ruleset: no deletion, no force push,
  changes only through a PR.

---

## 3 · Issues & GitHub Projects

<!-- diagram (stateDiagram-v2) removed on request — to be re-added later -->

1. Open an issue with a form
   ([bug](ISSUE_TEMPLATE/bug_report.yml) ·
   [feature](ISSUE_TEMPLATE/feature_request.yml) ·
   [task](ISSUE_TEMPLATE/task.yml)). Blank issues are disabled.
2. A maintainer applies labels and adds it to the
   [GitHub Project board](https://github.com/users/CarlosNeto-dev/projects/3)
   (`To do` → `In Progress` → `In Review` → `Done`; `Canceled` for dropped work).
   The task form adds its issue to the board by itself (`projects:` in
   `task.yml`); the bug and feature forms do not, because their `projects:`
   key is commented out.
3. Pick a card in **To do**, assign yourself, move it to **In Progress**.
4. Your PR closes the issue: put `Closes #<id>` in the description. Merging moves
   the card to **Done** automatically.

---

## 4 · Pull requests — fork → review → merge

<!-- diagram (sequenceDiagram) removed on request — to be re-added later -->

```bash
git switch develop && git pull upstream develop
git switch -c feature/1234-lobby-scene

# ...work, committing as you go...

# inside the dev-container; there is no lint script yet
pnpm typecheck && pnpm test && pnpm build

git push -u origin feature/1234-lobby-scene
# open the PR on GitHub, base = develop, fill the template
```

**PR rules**

- Base branch is **`develop`** (only release PRs target `main`).
- The [PR template](PULL_REQUEST_TEMPLATE.md) checklist must be complete.
- A **[CODEOWNERS](CODEOWNERS)** owner (Neto) reviews every PR. The ruleset
  only forces changes to arrive through a PR (0 required approvals), so this is
  a team rule, not a GitHub block.
- There are no PR checks: CI runs only on a `v*.*.*` tag. Run the commands above
  before you push. Squash-merge; the PR title becomes the changelog line.
  **Exception:** release PRs, and PRs that sync `main` into `develop`, use
  **"Create a merge commit"**. A squash there makes the two branches drift apart.
- Update docs — `README.md` **and** `README.pt-BR.md` — in the same PR.
- Run [`scripts/check-docs.sh`](../scripts/check-docs.sh) if you touched any
  `.md`: it checks the local links as well as the Mermaid diagrams.

**Commit messages** — [Conventional Commits](https://www.conventionalcommits.org):
`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`, `ci:` … Add `!` for a
breaking change. Never add a `Co-Authored-By` (or any similar) trailer for an AI tool to a commit message or PR.

---

## 5 · Versioning & release

[SemVer](https://semver.org): `MAJOR.MINOR.PATCH`, tag prefix `v`
(pre-releases: `v1.2.0-rc.1`).

<!-- diagram (sequenceDiagram) removed on request — to be re-added later -->

```bash
# 1. cut the release branch from develop
git switch develop && git pull upstream develop
git switch -c release/v1.2.0
# test on every device; commit only fixes and docs here
git push -u origin release/v1.2.0
# open a PR: base = main, merge with "Create a merge commit"

# 2. bring the release back into develop
#    (open a PR main -> develop, also a merge commit)

# 3. on main, after the release PR is merged:
git switch main && git pull upstream main
git tag v1.2.0
git push upstream v1.2.0        # ← the only trigger for GitHub Actions
```

[`workflows/release.yml`](workflows/release.yml) runs **only** on a `v*.*.*` tag
(pre-releases: `v*.*.*-*`). Pipeline: `guard` (a final tag must be on `main`; a
pre-release tag may also be on `release/*`) → `quality` (read `NODE_VERSION` from
`docker/.env.example`, `pnpm install` (flat, hoisted `node_modules`), then typecheck · test ·
`pnpm audit` (advisory, a warning) · build, then the Next.js standalone bundle is
zipped and smoke-tested (unzipped, `server.js` must answer, photos included)) →
`release` (`gh release create` with generated notes and `aegir-hotel-<tag>.zip`
attached). A failing typecheck, test or build stops the release. There is no lint
or format step yet. **That Release is the final, deliverable artifact.** The zip
runs on **Linux x64** only: the native image library (`sharp`) inside it is
built for the CI runner, so photos break on Windows, macOS or ARM.

---

## Related docs

[Aegir](../README.md) ·
[front-end/](../front-end/README.md) ·
[docker/](../docker/README.md) ·
[.devcontainer/](../.devcontainer/README.md) ·
[Português](CONTRIBUTING.pt-BR.md)
