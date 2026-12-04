# Wasla

**Wasla** is the campus app for students of the Faculty of Sciences and Techniques (FST), University of Nouakchott.
It helps students find university events, join clubs, connect with classmates and share all of it with
ready-made cards. Live at <https://wasla-brandak.vercel.app/>, in English and French.

## What a student can do

| | |
|---|---|
| **Account** | Sign up with email and password (email confirmation), sign in, reset a forgotten password. |
| **Events** | Browse and search the campus event directory, create an event (with an optional number of places), register in one tap and get an entry ticket with a personal QR code, cancel, add it to a calendar (`.ics`), share its link. Organisers see who registered and check tickets in at the door; checked-in students get a certificate of attendance. |
| **Clubs** | Start a club, join or leave one, see its members and events. Members are notified when the club posts an event. |
| **Students** | Profile with photo, student directory search, add classmates (also by QR code), and real-time messaging inside Wasla. |
| **Notifications** | Registrations, new club members, club events and new classmates, live with unread badges. |
| **Cards** | Every event, club and profile comes with generated cards: poster, social post, story, countdown, "I'll be there" card, link preview, recruitment poster, member card, club programme, student card, QR card. |
| **Design Studio** | Pick a card, fill it from an event, club or profile, edit it, then download PNG, export SVG or share it. |
| **Pingu Adventure** | The team's Nuit de l'Info 2026 game (KPS challenge), played inside Wasla at `/pingu`: a platformer whose world is made of the page's own HTML elements. |

## Backend (Supabase)

- **Auth**: Supabase email + password. A profile row is created by a trigger from the sign-up data.
- **Database** (Postgres, row-level security on every table): `profiles`, `clubs`, `club_members`, `events`,
  `event_registrations`, `contacts`, `conversations`, `conversation_members`, `messages`, `notifications`.
  Triggers keep counters (`going_count`, `members_count`) and write notifications; places and past events are
  enforced by the database (`event_full`, `event_past`). Counters are not writable by clients.
- **Realtime**: `messages` and `notifications` are streamed to the app (chat, badges).
- **Privacy**: signed-in students can read only the public columns of a profile (name, programme, bio, contact, photo); `student_number` and `faculty` are not readable by other students. Visitors who are not signed in only get a name, programme and photo from a shared profile link.
- **Storage**: public `avatars` bucket; each student can only write in their own folder (2 MB, JPEG/PNG/WebP).
- Shared links (`/e/<id>`, `/c/<id>`, `/u/<id>`) open the live item; `api/share.ts` and `api/og.ts` read it from
  Supabase to build the link preview. Older links that carry the item in the URL still open read-only.
- The client uses the project's public (publishable) key in `src/lib/supabase.ts`; override it with
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`. Schema history: the project's Supabase migrations.

**Dashboard settings to keep in place** (Authentication → URL configuration): Site URL `https://wasla-brandak.vercel.app`
and redirect URL `https://wasla-brandak.vercel.app/**`, so confirmation and password-reset emails open the app.

## Design notes: how the Brandak designs are used

The full, verified mapping (source file, adaptation, data) is in [`docs/BRANDAK-MAPPING.md`](docs/BRANDAK-MAPPING.md).
A guided tour with labelled sample data is at `/demo`.

The Wasla logo was imported once into Brandak, and the designs of the pack came out in Wasla colours
(teal `#0E7C7B`, saffron `#F2A541`, ink `#10233A`, sand `#F6EFE3`). We chose the designs that do a job in a
student's real journey, rather than using as many as possible. Each one lives inside the product:

| Brandak design (pack no.) | Where it lives in Wasla |
|---|---|
| Onboarding illustrations (1, 2, 4, 5) | Onboarding slides, shown once to first-time signed-out visitors on the home page; home page hero and feature tiles; sign-in and sign-up pages; empty states |
| Illustrations (40, 45, 46, 47) | One per event/club type: list cards, event pages, every generated card, link previews |
| Recolourable icons (54) | Mobile tab bar, header, quick actions, info rows |
| Empty states and errors (27, 28, 30, 31) | No search results, no messages, broken links / invalid tickets, offline |
| Help, FAQ, tip (20, 21, 24) | Help centre |
| "Sent" (33) | Registration confirmation |
| "Premier pas" badge (57) | Unlocked on a student's first registration |
| Trophy (40) | Club joined; locked certificate placeholder |
| App icon, splash, favicon (35–37) | Home-screen icon, launch screen, browser tab |
| Open Graph layout (59–63) | Site link preview, drawn by `api/og.ts` with the English logo and illustration 46 (the exported #59 file is not used: it carries the Arabic wordmark) |

**Designs rebuilt as live templates** (`src/cards/templates.ts`). They are drawn in SVG and filled with the real
Supabase data at render time, so they change as soon as the event, club or profile changes, and export to PNG/SVG:

| Brandak design (pack no.) | Wasla card | Data |
|---|---|---|
| "Place prise. Par moi." ticket (148) + QR stub of the boarding pass (90) | **Entry ticket**, given on registration | Attendee name, programme, photo; event title, date, place, organiser; unique ticket number; QR code to `/t/<code>`; "checked in" stamp |
| "Certificat de réussite" (92), *repurposed* | **Certificate of attendance** | Unlocked only after the organiser has checked the ticket in; QR code to verify it |
| "7 places restantes" (121) | **Places left** card | Live `capacity − registrations`; switches to "Full" |
| Profile card with figures (64) | **Student card** | Live counts of events, clubs and classmates |
| "J'y serai" (152), *repurposed* | "I'll be there" share card | Event + student |
| Countdown (177) | Countdown card | Days left, computed from the date |
| Programme (160–164), *repurposed* | Club programme | The club's upcoming events |
| Printable QR card (66), *repurposed* | "Scan to add me" card | QR code to the student's profile |
| Posters / social posts / story | Event poster, post, story, club recruitment | Event or club, with a QR code |
| OG images (59–63) | Link previews (`api/og.ts`) | Drawn on the server from the live item; the image URL carries a version of the content, so an edited event gets a new preview |

**Tickets and verification.** Every registration gets an unguessable ticket code (64 bits, generated by the database).
The QR code on the ticket opens `/t/<code>`, which calls `verify_ticket`:

- the **organiser** of the event sees the attendee (name, programme, photo) and can check them in or undo it
  (`set_ticket_check_in`, organiser only);
- the **ticket holder** sees their own ticket;
- **anyone else** only learns that the ticket is valid and for which (public) event, with no personal data.

Cancelling a registration invalidates its ticket. Students cannot write ticket codes or check-in columns.
Tickets and certificates are not editable in the Studio, so they can't be forged with a fake QR code.

Everything the app shows or generates uses the logo without the Arabic wordmark (`public/brand/*-en.png`), since the interface is in English and French only. A few exported pack images carry the Arabic wordmark (#59, #66, #98, #152, #161, #177); they are kept in `public/kit/` but not displayed. The full mapping is in [`docs/BRANDAK-MAPPING.md`](docs/BRANDAK-MAPPING.md).

## Pingu Adventure (Nuit de l'Info 2026)

The game lives in its own folder, `public/games/pingu-html-adventure/` (a copy of the game project, unchanged),
and is opened from the **Pingu Adventure** entry of the main menu, the home page banner or the footer.
The page `src/pages/Pingu.tsx` asks the game's own script, `pingu-embed.js`, to mount it in a Wasla element:
the game's `<div>`, `<button>`, `<ul>`, `<form>`… are added to Wasla's DOM inside a shadow root (no iframe),
so neither site styles nor game styles leak into the other. Wasla's language (EN/FR) is passed to the game and
follows the game when the player switches there; the game's settings and progress are kept in `localStorage`.

Architecture, API, update procedure and challenge compliance: [`docs/PINGU-INTEGRATION.md`](docs/PINGU-INTEGRATION.md); final checks: [`docs/PINGU-VERIFICATION.md`](docs/PINGU-VERIFICATION.md).

## Development

```bash
npm install
npm run dev
npm run build   # type-check + production build
npm run build:portable   # dist-portable/: a copy that opens with a double-click (file://)
```

The `index.html` at the root of the source is not the site: it loads `src/main.tsx`, which only Vite can
serve. Opened directly in a browser it shows a short message saying so. To open Wasla without a server
(a USB stick, a laptop without Node), run `npm run build:portable` and open `dist-portable/index.html`:
the code is turned into a classic script, pages use `index.html#/...` addresses, and the game reads its
files from `pingu-files.js` instead of downloading them. Data still comes from Supabase, so an internet
connection is needed for events, clubs and accounts. The normal build (`npm run build`, Vercel) is unchanged.

React 18 + TypeScript + Vite 5, styled with Tailwind CSS 4. Fonts (Sora, Inter) are self-hosted and embedded in exported SVG/PNG files.

```
src/lib/        supabase client, store (data + realtime), router, i18n (en/fr), share links, calendar
src/cards/      SVG card templates, QR codes, PNG/SVG export
src/components/ layout, UI primitives, card preview/gallery, pickers
src/pages/      home, welcome, auth, events, clubs, profile & classmates, messages, search, studio, help
api/            link previews (Vercel functions)
public/kit/     Brandak designs exported for Wasla (converted by convert.py)
public/games/pingu-html-adventure/   the Pingu Adventure game (own folder, mounted by src/pages/Pingu.tsx)
```
