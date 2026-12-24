<div align="center">

<img src="docs/readme/cover.webp" alt="Wird: the Today, Riwaq and night screens" width="100%" />

# وِرد — Wird

### A Quran memorization tracker, page by page

Your daily *wird* of the Quran: memorize a page, review it on schedule, and build your *riwaq*, an arcade of thirty arches, one star at a time.

[![Live demo](https://img.shields.io/badge/Live-Demo-0E5E5A?style=for-the-badge)](https://nawar-altibi.github.io/quran-memorizing/)
![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--ready-5A0FC8?style=flat-square&logo=pwa&logoColor=white)

</div>

---

## ✨ Features

| | |
|---|---|
| 🗓️ **Daily plan** | A "Today" screen with new pages to memorize and pages due for review. |
| 🔁 **Spaced repetition** | Reviews at 1, 3, 7, 14, 30 and 60-day intervals, split into near and far review so the load stays manageable. |
| 🧭 **Guided memorizing** | Each page is split into short passages: listen, fill the gaps, recite, then join them together. |
| 🕌 **Riwaq view** | Every memorized page is a zellige star, and every juz is an arch. Its stones colour in as you go. |
| 🏮 **Gentle streaks** | A lantern for each day, one rest day a week, and a soft return after time away. No points, no guilt. |
| 📖 **Mushaf reader** | Uthmani text by page, with juz and surah metadata. |
| 🎧 **Recitation** | Verse-by-verse audio from [EveryAyah](https://everyayah.com), with a choice of reciters. Played audio is cached for offline use. |
| 📚 **Tales and notes** | Fourteen illustrated tales of the people of the Quran, each from a cited hadith, that open as you memorize. Plus daily stories, prophet stories and short surah notes. |
| 📊 **Progress** | Streaks, daily logs and rating history (*itqan* / good / weak). |
| ☁️ **Optional account** | Sign in with Google to keep your progress and carry it between devices. Work done offline on two devices is joined, not overwritten. Without an account, everything stays on your device. |
| 💾 **Backup** | Export and import your data as a file. |
| 📱 **Installable PWA** | Works offline and installs on phone or desktop. Arabic-first, RTL. |

## 📱 A look inside

<div align="center">

| Today | Riwaq | Mushaf |
|:---:|:---:|:---:|
| <img src="docs/readme/today.webp" width="240" alt="Today: the lit arch and the pages due for review" /> | <img src="docs/readme/riwaq.webp" width="240" alt="Riwaq: thirty arches filling with stars" /> | <img src="docs/readme/page.webp" width="240" alt="Mushaf page with audio controls" /> |
| Pages to review, and the lantern of the day | One star a page, one arch a juz | Tap a verse to hear it, or hide the text and recite |

| Tales | Progress | Night |
|:---:|:---:|:---:|
| <img src="docs/readme/tales.webp" width="240" alt="Illustrated tales of the people of the Quran" /> | <img src="docs/readme/progress.webp" width="240" alt="Progress ring and the last sixteen weeks" /> | <img src="docs/readme/riwaq-night.webp" width="240" alt="Riwaq in the night theme" /> |
| Stories that open as you memorize | Where you are, and when you would finish | The same arches after sunset |

<sub>Screens show sample data.</sub>

</div>

## 🚀 Getting started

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
| `npm test` | Run unit tests (scheduler, sync) |
| `npm run data` | Re-download the Quran text from [api.quran.com](https://api.quran.com) into `public/data/quran.json` |

## 🗂️ Project structure

```
src/
├─ app/          App shell, routing, layout
├─ features/     account · memorize · onboarding · progress · riwaq · stories · today
├─ components/   Shared UI (Arch, Sheet, JuzPicker, Tile)
├─ content/      Tales, surah notes, prophet stories, daily content
├─ lib/          Scheduler, passages, sky, Quran data, audio, backup, sync, cloud, hooks
└─ store/        Zustand state (persisted locally)
scripts/         Quran data fetcher
public/data/     Bundled Quran text
firestore.rules  Who may read and write a save (its owner, nobody else)
```

## 🧱 Tech stack

React 19 · TypeScript · Vite · Zustand · React Router · Motion · Vitest · vite-plugin-pwa · Firebase (Auth, Firestore), loaded only when an account is used

## 🌐 Deployment

Pushes to `master` are built and published to GitHub Pages by `.github/workflows/deploy.yml`.

To try accounts without touching real data, run `npx firebase-tools emulators:start --only auth,firestore` and `npm run dev -- --mode emulator`. After editing `firestore.rules`, publish them with `npx firebase-tools deploy --only firestore`.

## 🔒 Contributions

This is a personal project and is not open to direct edits. Pull requests are reviewed by the owner only, and `master` is protected. Bug reports are welcome through [Issues](https://github.com/Nawar-Altibi/quran-memorizing/issues).

## 📄 License

© Nawar Altibi. All rights reserved.

## 🙏 Credits

Quran text and page metadata from [Quran.com API](https://quran.com). Recitation audio from [EveryAyah](https://everyayah.com). For deeper study, consult a trusted tafsir such as Ibn Kathir or Al-Sa'di.

<div align="center">

*وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ*

</div>
