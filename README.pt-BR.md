<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="front-end/public/brand/logo-dark.svg">
    <img alt="Aegir: um hipocampo, metade cavalo e metade peixe" src="front-end/public/brand/logo-light.svg" width="300">
  </picture>
</p>

<h3 align="center">Um hotel nas falésias de Milos, onde o único vizinho é o Egeu.</h3>

<p align="center"><a href="README.md">English</a> · <strong>Português</strong></p>

<p align="center">
  <img alt="O hotel na falésia ao pôr do sol" src=".github/assets/readme/landing.jpg" width="100%">
</p>

---

## Chegue

Na costa sudoeste de Milos, nas Cíclades, a estrada acaba onde a falésia
começa. O Aegir fica nessa borda: paredes brancas, rocha vulcânica e o mar
lá embaixo, em cada tom que o dia dá a ele.

O site é contado como um curta. Você chega, percorre o hotel, escolhe onde
dormir, vive um dia do nascer ao pôr do sol, atravessa a ilha e sai por uma
galeria do que viu.

---

## Durma

<p align="center">
  <img alt="Onde dormir: uma suíte por vez, com a foto e os dados" src=".github/assets/readme/suites.jpg" width="100%">
</p>

Seis suítes, uma por vez, cada uma com o que importa antes de escolher: o
espaço por dentro e por fora, quantos hóspedes cabem, o banho e a piscina.

Abra uma e ela ocupa a tela. Os detalhes se abrem como gavetas, a estadia
espera embaixo e, com as datas certas, sobe uma aba: **segure para
reservar.**

<p align="center">
  <img alt="A página da suíte: a foto em tela cheia, os detalhes e a estadia" src=".github/assets/readme/suite-page.jpg" width="100%">
</p>

---

## Explore a ilha

<p align="center">
  <img alt="Um mapa de relevo de Milos com uma câmera que voa entre os lugares" src=".github/assets/readme/island.jpg" width="100%">
</p>

Milos como um mapa de relevo. A rolagem leva uma câmera das rochas brancas
de Sarakiniko à vila de pescadores de Mandrakia e ao teatro antigo, e cada
parada mostra a distância até a sua porta.

<p align="center">
  <img alt="A ilha no celular: o mapa com os números e o cartão recolhido" src=".github/assets/readme/island-phone.jpg" width="260">
</p>
<p align="center"><sub>No celular o mapa fica, e cada lugar abre como uma gaveta.</sub></p>

---

## Reserve, pague, volte

- **Reserve num gesto.** Escolha as datas e os hóspedes e segure para confirmar.
- **Pague com PIX.** Um QR code embaixo do ticket; "Já paguei" confere por você.
- **Suas estadias num lugar só.** A próxima viagem como capa, depois o que
  falta pagar, o que vem e o que passou. Os planos mudaram? Cancele
  segurando um botão, até 72 horas antes do check-in.
- **Sua conta, do seu jeito.** Troque o nome, o e-mail ou a senha, ou exclua
  a conta, numa página só.

---

## Do sofá

<p align="center">
  <img alt="Modo TV: a landing como uma fileira curva de cartões, no controle remoto" src=".github/assets/readme/tv.jpg" width="100%">
</p>

Na TV, a página longa vira uma fileira curva de cartões-postais, no controle
remoto. Escolha uma suíte e reserve sem sair do sofá.

---

## Feito para ser confortável

- **O seu ritmo.** Uma rolagem suave que você pode deixar mais lenta, e uma
  versão calma para quem prefere menos movimento.
- **Os seus olhos.** Tema claro ou escuro, texto maior, outras fontes, alto
  contraste, um foco mais visível e outro cursor.
- **A sua conexão.** "Gráficos" (Leve, Médio, Pesado) escolhe o peso das
  fotos. No celular, a landing inteira custa cerca de 0,6 MB no Leve.
- **A sua tela.** Do celular de 360 px ao monitor 4K e à TV da sala.

---

## Por trás das paredes

O Aegir é um front-end **Next.js 15** e **React 19** em **TypeScript** e
SCSS Modules. O movimento vem do **GSAP** com ScrollTrigger, e a rolagem
suave do **Lenis**. Reservas, pagamentos e contas vêm de um
[back-end FastAPI](https://github.com/vinicius507/iesp-analise-e-projeto-de-sistemas)
separado. 1299 testes Vitest cuidam dele, e tudo roda no Docker.

<details>
<summary><strong>Rode na sua máquina</strong></summary>

<br>

Você precisa do Docker Desktop (ou do Docker Engine com o Compose v2). Mais nada.

```bash
git clone https://github.com/CarlosNeto-dev/aegir-hotel.git
cd aegir-hotel/docker
cp .env.example .env
docker compose up --build
```

Abra <http://localhost:5173>.

- A landing funciona sozinha. A reserva e as páginas da conta precisam do
  back-end na porta `8000`; em desenvolvimento o Next encaminha `/api/*` para ele.
- Comandos, o container e o override de GPU:
  [`docker/README.pt-BR.md`](docker/README.pt-BR.md) e
  [`front-end/README.pt-BR.md`](front-end/README.pt-BR.md).
- O fluxo (branches, pull requests, releases):
  [`.github/CONTRIBUTING.pt-BR.md`](.github/CONTRIBUTING.pt-BR.md).

</details>

---

<p align="center"><sub>O Aegir não é um hotel real. É um site feito para um projeto acadêmico; as fotos, as suítes e os preços fazem parte da história.</sub></p>

<p align="center"><sub><a href="LICENSE">MIT</a> © 2026 Carlos Neto</sub></p>

---

## Documentação relacionada

[front-end/](front-end/README.pt-BR.md) ·
[Fluxo de contribuição](.github/CONTRIBUTING.pt-BR.md) ·
[docker/](docker/README.pt-BR.md) ·
[.devcontainer/](.devcontainer/README.pt-BR.md) ·
[CLAUDE.md](CLAUDE.md) ·
[English](README.md)
