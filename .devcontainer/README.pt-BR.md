<p align="center">
  <a href="../README.pt-BR.md">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../front-end/public/brand/logo-dark.svg">
      <img alt="Aegir" src="../front-end/public/brand/logo-light.svg" width="140">
    </picture>
  </a>
</p>

<h1 align="center">A oficina</h1>

<p align="center"><em>Por trás das paredes do Aegir: o editor montado dentro do container, em <code>.devcontainer/</code>.</em></p>

<p align="center"><a href="../README.pt-BR.md">Aegir</a> · <a href="README.md">English</a> · <strong>Português</strong></p>

<p align="center">
  <img alt="Dev Containers compose" src="https://img.shields.io/badge/Dev%20Containers-compose-171614?style=flat-square&logo=visualstudiocode&logoColor=white">
  <img alt="service website" src="https://img.shields.io/badge/service-website-171614?style=flat-square&logo=docker&logoColor=white">
</p>

```
.devcontainer/
└── frontend/
    └── devcontainer.json     # dev-container do cliente web
```

> Este é o **passo 1** do fluxo de contribuição — guia completo em
> [`../.github/CONTRIBUTING.pt-BR.md`](../.github/CONTRIBUTING.pt-BR.md).

---

## O que faz

`frontend/devcontainer.json` **não** define uma imagem própria. Ele aponta para
[`../docker/docker-compose.yml`](../docker/docker-compose.yml) e conecta o editor
ao serviço **`website`** (o estágio `debugger` do `docker/Dockerfile.frontend`).

Ao usar **Reopen in Container**:

1. `website` é construído e iniciado via Compose — o comando normal dele
   (`pnpm install && pnpm run dev …`) roda do jeito que está, então o servidor
   de dev sobe **sozinho**, sem precisar digitar nada.
2. O editor abre um terminal integrado em `/app` pra qualquer outra coisa que
   você precisar (git, lint, scripts avulsos).

Porta encaminhada: `5173` (Next dev) — igual à do `docker/.env`.

---

## Extensões instaladas no container

| Extensão | Para |
|----------|------|
| `dbaeumer.vscode-eslint` | lint |
| `esbenp.prettier-vscode` | formatação (format-on-save) |
| `glenn2223.live-sass` | compilação opcional de SCSS → CSS isolado |
| `stylelint.vscode-stylelint` | lint de SCSS |
| `ms-azuretools.vscode-docker` | ferramentas Docker / Compose |
| `slevesque.shader` | sintaxe GLSL (shaders r3f no futuro) |

As configurações do Live Sass Compiler (`liveSassCompile.settings.*`) geram um
`.css` `expanded` + source map em **uma pasta dedicada**,
[`front-end/app/_styles/css/`](../front-end/app/_styles) (o `savePath` é relativo ao workspace,
e o `workspaceFolder` é `/app`) — não ao lado de cada `.scss`. O `*.module.scss`
está na `excludeList`: os estilos de componente são compilados só pelo Next. O
conteúdo da pasta é ignorado pelo git (o Live Sass cria a pasta; não há `.gitkeep`) —
veja [`../.gitignore`](../.gitignore).

Esse CSS é para inspeção / uso isolado; **o app nunca importa ele**. O Next
compila `.scss` no import (`app/layout.tsx` → `import "./_styles/main.scss"`).

### `files.autoSave: onFocusChange`

Definido de propósito. O padrão do editor é `off` — um buffer não salvo nunca
chega no arquivo do bind mount, então o Fast Refresh do Next não tem o que reagir até
você fechar a aba. `onFocusChange` grava o arquivo assim que você troca pro
navegador ou pro terminal, que é exatamente quando você quer o HMR disparando.
Recarregue a janela depois de mudar isso (não precisa `Rebuild` — é config de
editor).

---

## Por que uma subpasta `frontend/`?

Dev Containers suporta múltiplas configurações, uma por subpasta de
`.devcontainer/`. O projeto é só front-end hoje; se algum serviço separado
precisar do próprio container, ele ganha uma pasta irmã e o editor mostra um
seletor no "Reopen in Container".

---

## Documentação relacionada

[Aegir](../README.pt-BR.md) ·
[front-end/](../front-end/README.pt-BR.md) ·
[Fluxo de contribuição](../.github/CONTRIBUTING.pt-BR.md) ·
[docker/](../docker/README.pt-BR.md) ·
[CLAUDE.md](CLAUDE.md) ·
[English](README.md)
