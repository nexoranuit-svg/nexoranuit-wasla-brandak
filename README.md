# Wasla

**Wasla** is the campus app for students of the Faculty of Sciences and Techniques (FST), University of Nouakchott.
It helps students find university events, join clubs, connect with classmates and share all of it with
ready-made cards. Live at <https://wasla-brandak.vercel.app/>, in English and French.

## What a student can do

| | |
|---|---|
| **Account** | Sign up with email and password (email confirmation), sign in, reset a forgotten password. |
| **Events** | Browse and search the campus event directory, create an event (with an optional number of places), register in one tap, cancel, add it to a calendar (`.ics`), share its link. Organisers see who registered. |
| **Clubs** | Start a club, join or leave one, see its members and events. Members are notified when the club posts an event. |
| **Students** | Profile with photo, student directory search, add classmates (also by QR code), and real-time messaging inside Wasla. |
| **Notifications** | Registrations, new club members, club events and new classmates, live with unread badges. |
| **Cards** | Every event, club and profile comes with generated cards: poster, social post, story, countdown, "I'll be there" card, link preview, recruitment poster, member card, club programme, student card, QR card. |
| **Design Studio** | Pick a card, fill it from an event, club or profile, edit it, then download PNG, export SVG or share it. |

## Backend (Supabase)

- **Auth**: Supabase email + password. A profile row is created by a trigger from the sign-up data.
- **Database** (Postgres, row-level security on every table): `profiles`, `clubs`, `club_members`, `events`,
  `event_registrations`, `contacts`, `conversations`, `conversation_members`, `messages`, `notifications`.
  Triggers keep counters (`going_count`, `members_count`) and write notifications; places and past events are
  enforced by the database (`event_full`, `event_past`). Counters are not writable by clients.
- **Realtime**: `messages` and `notifications` are streamed to the app (chat, badges).
- **Storage**: public `avatars` bucket; each student can only write in their own folder (2 MB, JPEG/PNG/WebP).
- Shared links (`/e/<id>`, `/c/<id>`, `/u/<id>`) open the live item; `api/share.ts` and `api/og.ts` read it from
  Supabase to build the link preview. Older links that carry the item in the URL still open read-only.
- The client uses the project's public (publishable) key in `src/lib/supabase.ts`; override it with
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`. Schema history: the project's Supabase migrations.

**Dashboard settings to keep in place** (Authentication → URL configuration): Site URL `https://wasla-brandak.vercel.app`
and redirect URL `https://wasla-brandak.vercel.app/**`, so confirmation and password-reset emails open the app.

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

The app uses the logo without the Arabic wordmark (`public/brand/*-en.png`), since the interface is in English and French only.

## Development

```bash
npm install
npm run dev
npm run build   # type-check + production build
```

React 18 + TypeScript + Vite 5, styled with Tailwind CSS 4. Fonts (Sora, Inter) are self-hosted and embedded in exported SVG/PNG files.

```
src/lib/        supabase client, store (data + realtime), router, i18n (en/fr), share links, calendar
src/cards/      SVG card templates, QR codes, PNG/SVG export
src/components/ layout, UI primitives, card preview/gallery, pickers
src/pages/      home, welcome, auth, events, clubs, profile & classmates, messages, search, studio, help
api/            link previews (Vercel functions)
public/kit/     Brandak designs exported for Wasla (converted by convert.py)
```
