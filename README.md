# Wasla

**Wasla** is the campus app for students of the Faculty of Sciences and Techniques (FST), University of Nouakchott.
It helps students find university events, join clubs, connect with classmates and share all of it with
ready-made cards. Live at <https://wasla-brandak.vercel.app/>, in English and French.

## What a student can do

| | |
|---|---|
| **Events** | Create an event, browse and search events, mark "I'm going", add it to a calendar (`.ics` with a reminder), share its link. |
| **Clubs** | Start a club, join one, contact it (WhatsApp, email or link), list its events. |
| **Classmates** | Create a profile with a photo, show a QR code, add classmates by scanning theirs, message them on WhatsApp or by email. |
| **Cards** | Every event, club and profile comes with cards that are generated automatically: poster, social post, story, countdown, "I'll be there" card, link preview, recruitment poster, member card, club programme, student card, QR card. |
| **Design Studio** | Pick a card, fill it from an event, club or profile, edit text, date, place and image, preview it live, then download PNG, export SVG or share it. |

## How it works today

- Everything is stored **on the device** (browser `localStorage`). There is no account and no server-side database.
- Events, clubs and profiles travel between students through **links and QR codes**: the link itself carries the item
  (`/e/…`, `/c/…`, `/u/…`), and opening it lets the receiver save it.
- Shared links get a **real preview image**: `api/share.ts` adds the right Open Graph tags and `api/og.ts`
  draws a 1200×630 card for that event, club or profile.
- Not available yet, because they need a backend: in-app chat, a campus-wide event directory, notifying organisers of sign-ups.
  The app says so where it matters and does not simulate them.

## Design notes: how the Brandak designs are used

The Wasla logo was imported once into Brandak, and the designs of the pack came out in Wasla colours
(teal `#0E7C7B`, saffron `#F2A541`, ink `#10233A`, sand `#F6EFE3`). They are used inside the product, where they do a job:

| Brandak design | Where it lives in Wasla |
|---|---|
| Onboarding illustrations (×4) | Welcome flow; home page hero and feature tiles |
| Illustrations (ideas, planning, places, trophy, share, notify) | One per event/club type: list cards, event pages, every generated card, link previews |
| Recolourable icons | Mobile tab bar, header, quick actions, info rows |
| Empty states (search, messages), 404, offline | No search results, Messages, broken links, offline banner |
| Help centre, FAQ, tip | Help page |
| "Sent" illustration | Attendance confirmation |
| "Premier pas" badge | Unlocked on the first saved event (profile + confirmation) |
| Trophy | Club joined confirmation, competition events |
| App icon, splash, favicon | Home-screen icon, launch screen, browser tab |
| Open Graph image | Site link preview |

**Repurposed designs**, rebuilt as live templates (`src/cards/templates.ts`) that fill in with real data:

- the "J'y serai" (*I'm attending*) post becomes the **student card** and the **"I'll be there" card** after signing up for an event;
- the countdown post becomes a **countdown card** computed from the event date;
- the "Programme" design becomes the **club programme**, listing the club's upcoming events;
- the printable QR card becomes the **"Scan to add me" card**, with a real QR code to the student's profile.

The Arabic part of the logo is cropped out for the English/French interface (`public/brand/*-en.png`); the original files are kept.

## Development

```bash
npm install
npm run dev
npm run build   # type-check + production build
```

React 18 + TypeScript + Vite 5, styled with Tailwind CSS 4. Fonts (Sora, Inter) are self-hosted and embedded in exported SVG/PNG files.

```
src/lib/        store (on-device data), router, i18n (en/fr), share links, calendar
src/cards/      SVG card templates, QR codes, PNG/SVG export
src/components/ layout, UI primitives, card preview/gallery, pickers
src/pages/      home, welcome, events, clubs, profile & classmates, messages, search, studio, help
api/            link previews (Vercel functions)
public/kit/     Brandak designs exported for Wasla (converted by convert.py)
```
