<div align="center">

<img src="docs/readme/cover.webp" alt="The arch and its lit lamp on a laptop at sunset and on a phone at night, and a finished juz on a phone by day, over old Damascus" width="100%" />

# وِرد — Wird

### A Quran memorization tracker, page by page

Your daily *wird* of the Quran: memorize a page, review it on schedule, and build your *riwaq*, an arcade of thirty arches, one star at a time.

[![Live demo](https://img.shields.io/badge/Live-Demo-0E5E5A?style=for-the-badge)](https://wird-hifz.web.app/)
![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--ready-5A0FC8?style=flat-square&logo=pwa&logoColor=white)

</div>

---

<table>
<tr>
<td width="34%"><img src="docs/readme/tour.webp" alt="A short tour on a phone: a star flies from the sky of the arch to its place in the wall, the lamp takes light and swings when pushed, a finished juz opens, a tale is read, and the ray of each juz lights up" /></td>
<td>

### An arch to stand in, not a dashboard

You stand inside a Damascene arch, under its hanging lamp. **The sky seen through it is the sky of this very minute**, dark before dawn and copper at sunset, with the domes and palms of the old city on the horizon. Below the sky is the wall you are building.

- Each page you memorize earns **one star**. It appears in the sky of the arch, then flies down to its own place in the wall. Each juz is one arch, and thirty arches make the *riwaq*.
- Finish the day's pages and **the lamp takes light**. Push it with a finger and it swings.
- The day's work hangs on a **string of prayer beads**; each page done fills one bead.
- A streak is a **rope of lanterns**, with one rest day a week and a soft return after time away. No points, no guilt.

</td>
</tr>
</table>

## What it does

| | |
|---|---|
| **A plan for today** | New pages to memorize and pages due for review, and nothing else. |
| **Spaced repetition** | Reviews after 1, 3, 7, 14, 30 and 60 days, split into near and far so the load stays light. |
| **Guided memorizing** | A page is split into short passages: listen, fill the gaps, recite, then join them. |
| **A mushaf that helps you recite** | Uthmani text by page. Hide it all, or all but the first word of each verse, and touch a verse to check yourself. Swipe to turn the page. |
| **Recitation** | Verse by verse from [EveryAyah](https://everyayah.com), with a choice of 14 reciters. The ayahs run on without a gap where the browser allows it, the page follows the voice, what you played stays available offline, and a connection that drops or hangs is retried from the same second, on a second host if need be. |
| **Tales that open as you memorize** | Fourteen illustrated tales of the people of the Quran, each from a cited hadith, behind a wooden lattice until you reach them. Prophet stories and short notes on the surahs too. |
| **Progress as a sunburst** | Thirty rays, one for each juz, with the last sixteen weeks under them and the month you would finish in. |
| **An account only if you want one** | Sign in with Google to carry your progress between devices. Work done offline on two devices is joined, not overwritten. Without an account, everything stays on your device. |
| **Tafsir at hand** | Press an ayah's number for its tafsir (Al-Mukhtasar or Al-Muyassar) and, where there is one, the reason it was revealed. |
| **Yours to keep** | Export and import your data as a file. |
| **Installable** | A PWA that works offline on phones and laptops. Arabic first, right to left. |

## A look inside

<div align="center">

| Today | Riwaq | Mushaf |
|:---:|:---:|:---:|
| <img src="docs/readme/today.webp" width="240" alt="Today: the lamp is lit and the day's pages are done" /> | <img src="docs/readme/riwaq.webp" width="240" alt="Riwaq: thirty arches filling with stars" /> | <img src="docs/readme/page.webp" width="240" alt="Reciting a page with only the first word of each verse showing" /> |
| The day is done and the lamp is lit | One star a page, one arch a juz | Recite from the first word, then touch to check |

| Tales | Progress | Night |
|:---:|:---:|:---:|
| <img src="docs/readme/tales.webp" width="240" alt="Illustrated tales of the people of the Quran" /> | <img src="docs/readme/progress.webp" width="240" alt="A sunburst with a ray for each juz, and the last sixteen weeks" /> | <img src="docs/readme/riwaq-night.webp" width="240" alt="Riwaq in the night theme" /> |
| Stories that open as you memorize | A ray for every juz | The same arches after sunset |

</div>

<img src="docs/readme/laptop.webp" alt="The progress screen on a laptop: the sunburst in the sky and sixteen weeks of stars under it" width="100%" />

<div align="center"><sub>Screens show sample data.</sub></div>

## Getting started

Requires Node.js 20 or later.

```bash
git clone https://github.com/Nawar-Altibi/quran-memorizing.git
cd quran-memorizing
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm test` | Run unit tests (scheduler, sync, sky, juz names) |
| `npm run data` | Re-download the Quran text from [api.quran.com](https://api.quran.com) into `public/data/quran.json` |
| `node scripts/build-tafsir.mjs quran.db` | Rebuild the tafsir files from the Tafsir Center's [database](https://huggingface.co/datasets/tafsircenter/tafsir-mcp-data) |

## Project structure

```
src/
├─ app/          App shell, routing, layout
├─ features/     account · memorize · onboarding · progress · riwaq · stories · today · tour
├─ components/   Shared UI (Scene, Arch, Lamp, EarnedStar, Sky, SkyHead, Sheet, Pick, JuzPicker)
├─ content/      Tales, surah notes, prophet stories, daily content
├─ lib/          Scheduler, passages, sky, Quran data, audio, backup, sync, cloud, hooks
└─ store/        Zustand state (persisted locally)
scripts/         Quran data fetcher
public/data/     Quran text, two tafsirs and the reasons of revelation
moved/           The page left at the old address
firestore.rules  Who may read and write a save (its owner, nobody else)
```

## Tech stack

React 19 · TypeScript · Vite · Zustand · React Router · Motion · Vitest · vite-plugin-pwa · Firebase (Auth, Firestore), loaded only when an account is used

## Deployment

The site is on Firebase Hosting: `npm run build`, then `npx firebase-tools deploy --only hosting`. A push to `master` does not publish it.

Its first address, on GitHub Pages, only sends people to the new one together with what they had saved. That page is in `moved/`, published by `.github/workflows/deploy.yml`.

To try accounts without touching real data, run `npx firebase-tools emulators:start --only auth,firestore` and `npm run dev -- --mode emulator`. After editing `firestore.rules`, publish them with `npx firebase-tools deploy --only firestore`.

## Contributions

This is a personal project and is not open to direct edits. Pull requests are reviewed by the owner only, and `master` is protected. Bug reports are welcome through [Issues](https://github.com/Nawar-Altibi/quran-memorizing/issues).

## License

© Nawar Altibi. All rights reserved.

## 🙏 Credits

Quran text and page metadata from [Quran.com API](https://quran.com). Recitation audio from [EveryAyah](https://everyayah.com). Al-Mukhtasar, Al-Muyassar and the reasons of revelation from the [Tafsir Center for Quranic Studies](https://tafsir.net), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): the wording is unchanged, while ayahs explained together are grouped and each reason is filed under the ayahs it names. For deeper study, consult a trusted tafsir such as Ibn Kathir or Al-Sa'di.

<div align="center">

*وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ*

</div>
