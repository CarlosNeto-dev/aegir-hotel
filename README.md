<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="front-end/public/brand/logo-dark.svg">
    <img alt="Aegir: a hippocampus, half horse and half fish" src="front-end/public/brand/logo-light.svg" width="300">
  </picture>
</p>

<h3 align="center">A hotel on the cliffs of Milos, where the Aegean is the only neighbour.</h3>

<p align="center"><strong>English</strong> · <a href="README.pt-BR.md">Português</a></p>

<p align="center">
  <img alt="The hotel on the cliff at sunset" src=".github/assets/readme/landing.jpg" width="100%">
</p>

---

## Arrive

On the south-west coast of Milos, in the Cyclades, the road ends where the
cliff begins. Aegir sits on that edge: white walls, volcanic rock and the
sea below, in every shade the day gives it.

The site is told like a short film. You arrive, walk the grounds, choose
where to sleep, live one day from sunrise to sunset, cross the island and
leave through a gallery of what you saw.

---

## Sleep

<p align="center">
  <img alt="Where to sleep: one suite at a time, with its photo and facts" src=".github/assets/readme/suites.jpg" width="100%">
</p>

Six suites, shown one at a time, each with the facts that matter before you
choose: the space inside and out, how many guests it holds, the bath and
the pool.

Open one and it fills the screen. The details unfold like drawers, the stay
waits at the bottom, and when the dates are right a tab rises: **hold it to
book.**

<p align="center">
  <img alt="The suite page: the photo full screen, the details and the stay" src=".github/assets/readme/suite-page.jpg" width="100%">
</p>

---

## Explore the island

<p align="center">
  <img alt="A relief map of Milos with a camera that flies between places" src=".github/assets/readme/island.jpg" width="100%">
</p>

Milos as a relief map. The scroll flies a camera from the white rocks of
Sarakiniko to the fishing village of Mandrakia and the ancient theatre, and
every stop shows how far it is from your door.

<p align="center">
  <img alt="The island on a phone: the map with the numbers and a folded card" src=".github/assets/readme/island-phone.jpg" width="260">
</p>
<p align="center"><sub>On a phone the map stays and each place opens like a drawer.</sub></p>

---

## Book, pay, come back

- **Book in one gesture.** Pick the dates and the guests, then hold to confirm.
- **Pay with PIX.** A QR code under the ticket; "Já paguei" checks it for you.
- **Your stays in one place.** The next trip as a cover, then what is due,
  what is coming and what has passed. Plans change: cancel by holding a
  button, up to 72 hours before check-in.
- **Your account, your rules.** Change your name, e-mail or password, or
  delete the account, from one page.

---

## From the sofa

<p align="center">
  <img alt="TV mode: the landing as a curved row of cards, driven by a remote" src=".github/assets/readme/tv.jpg" width="100%">
</p>

On a TV the long page turns into a curved row of postcards, driven by the
remote. Choose a suite and book it without leaving the sofa.

---

## Made to be comfortable

- **Your pace.** Smooth scrolling you can slow down, and a calm version for
  anyone who prefers less motion.
- **Your eyes.** Light or dark theme, larger text, other fonts, high
  contrast, a clearer focus ring and cursor.
- **Your connection.** "Gráficos" (Light, Medium, Heavy) sets how heavy the
  photos are. On a phone the whole landing costs about 0.6 MB on Light.
- **Your screen.** From a 360 px phone to a 4K monitor and the living-room TV.

---

## Behind the walls

Aegir is a **Next.js 15** and **React 19** front end in **TypeScript** and
SCSS Modules. Motion comes from **GSAP** with ScrollTrigger and smooth
scrolling from **Lenis**. Bookings, payments and accounts come from a
separate [FastAPI back-end](https://github.com/vinicius507/iesp-analise-e-projeto-de-sistemas).
1471 Vitest tests guard it, and everything runs in Docker.

<details>
<summary><strong>Run it on your machine</strong></summary>

<br>

You need Docker Desktop (or Docker Engine with Compose v2). Nothing else.

```bash
git clone https://github.com/CarlosNeto-dev/aegir-hotel.git
cd aegir-hotel/docker
cp .env.example .env
docker compose up --build
```

Open <http://localhost:5173>.

- The landing works on its own. Booking and the account pages need the
  back-end on port `8000`; Next forwards `/api/*` to it in development.
- Commands, the container and the GPU override:
  [`docker/README.md`](docker/README.md) and
  [`front-end/README.md`](front-end/README.md).
- The workflow (branches, pull requests, releases):
  [`.github/CONTRIBUTING.md`](.github/CONTRIBUTING.md).

</details>

---

<p align="center"><sub>Aegir is not a real hotel. It is a website made for an academic project; the photos, suites and prices are part of the story.</sub></p>

<p align="center"><sub><a href="LICENSE">MIT</a> © 2026 Carlos Neto</sub></p>

---

## Related docs

[front-end/](front-end/README.md) ·
[Contribution workflow](.github/CONTRIBUTING.md) ·
[docker/](docker/README.md) ·
[.devcontainer/](.devcontainer/README.md) ·
[CLAUDE.md](CLAUDE.md) ·
[Português](README.pt-BR.md)
