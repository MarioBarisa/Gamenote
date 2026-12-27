<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/assets/newAssets/GamenoteBannerDarkMode.png">
    <img src="src/assets/newAssets/GamenoteBannerLightMode.png" width="305" alt="Gamenote">
  </picture>
</div>

<h2 align="center">Your gaming journal</h2>

<div align="center">
  <a href="https://gamenote.eu">Web app</a> ·
  <a href="https://github.com/MarioBarisa/GamenoteMobile">iOS app</a> ·
  <a href="mailto:mario@barisa.me">Feedback</a>
</div>

<div align="center">
  <img src="https://img.shields.io/badge/Vue-3-35495E?logo=vuedotjs" alt="Vue 3">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-0F172A?logo=tailwindcss" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/daisyUI-5-1D232A?logo=daisyui" alt="daisyUI 5">
  <img src="https://img.shields.io/badge/Supabase-181818?logo=supabase" alt="Supabase">
  <img src="https://img.shields.io/badge/Netlify-014847?logo=netlify" alt="Netlify">
</div>

<picture>
  <source media="(max-width: 767px)" srcset="references/gamenote-mobile.webp">
  <img src="references/gamenote.webp" alt="Gamenote library, groups, profile achievements, play statuses, Player One vs. Lea, theme options, activity charts, importers and Recap">
</picture>

## Your library

- **Statuses** — Filter by Playing, Completed, Paused, Backlog, Dropped or Wishlist. Log hours, ratings, achievements and notes as you play.
- **Importers** — Pick games from Steam or PlayStation and bring over available playtime and achievements.
- **Groups** — Build a series or a weekend co-op list. Browse the covers, rate the group and share it.
- **TCG mode** — Tilt a game card to see its foil finish. A 5/5 rating unlocks holo, 100% progress unlocks gold, and both unlock prism.
- **Profile achievements** — Earn badges for milestones in your library, playtime and completed games.
- **Customization** — Pick a theme, resize game cards and choose which animations play.
- **Stats & Recap** — Explore your monthly timeline, compare genres and revisit your most-played games of the year.

## Share and compare

- **Public profiles** — Choose what to share and send your profile link. Personal notes stay private.
- **Comparisons** — Compare two public profiles side by side. See how your hours, progress and ratings differ for the same game on the same platform.

<details>
<summary>Run locally · Vue 3, Vite and Supabase</summary>

With Node.js 24, run `npm ci`. Copy [`.env.example`](.env.example) to `.env` and add your Supabase URL and public anon key. Keep secrets out of `VITE_` variables.

Use `npm run dev` for the web app or `npm run dev:netlify` for Netlify Functions and Edge Functions.

</details>

## License

[PolyForm Noncommercial 1.0.0](LICENSE) covers the code. You may fork, modify, and self-host it for noncommercial use. Include the license or its URL and the required copyright notice when sharing copies.

Commercial use, including sales, subscriptions, and ads, is prohibited. The author also asks that you avoid soliciting donations for derivative projects.

**Brand and artwork** are excluded. Mario Bariša reserves all rights to the Gamenote name, logo, Lea mascot, and original graphics. Derivative projects must use a different name and their own artwork. Third-party licenses still apply.

## University project

Gamenote began as **A Specialized Web Application for Managing a Personal Video Game Library**, a [Software Engineering](https://ntankovic.unipu.hr/pi) project at the [Faculty of Informatics in Pula](https://www.fip.unipu.hr).

- **Author** — Mario Bariša
- **Instructors** — Alesandro Žužić, mag. inf., and [Nikola Tanković, PhD](https://ntankovic.unipu.hr), Assistant Professor

[Interactive Figma prototype](https://www.figma.com/proto/5m6XMsznSpRlDz2y5LX8BH/Gamenote?node-id=0-1&t=2tFCUSzA41azXTAf-1) · [Project diagrams](https://mariobarisa.craft.me/gamenotediagrams) · [Project documentation (PDF)](https://mariobarisa.craft.me/gamenotedokumentacija)

<details>
<summary>Original project brief</summary>

The assignment called for a single library of games a player had finished or was still playing. Each entry would record the title, platform, playtime, genre, publisher, rating, achievement completion percentage, personal notes, and play period, including whether the player was still active.

The planned analytics included a genre breakdown, most-used platforms, a chronological activity feed on the home page, and a player profile highlighting gaming preferences.

The original stretch goals prioritized sign-in and a profile with a biography, photo, and social links. Other ideas included following players, a feed of their activity, links to game wikis and maps, and Metacritic scores.

</details>

## Copyright

Copyright © 2026–2027 Mario Bariša
