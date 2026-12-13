Parizz helps people in India find gifts they wouldn’t spot in their usual shops.

Built in the existing Next.js 16.4 App Router project with TypeScript, Tailwind 4, Supabase. The UI uses Hallmark’s Hum theme, including locally served Chillax, paper grain, torn photo edges, and pear card-stock controls.

## Run locally

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Open http://localhost:3000. The homepage keeps the animated gift and a short community preview. `/discover` contains the full gift feed, search, filters and pagination; `/finder` offers the guided gift finder. Old homepage filter links redirect to `/discover` with their filters preserved. Without credentials, browsing, filters, the guided finder, and honest empty states work. `/preview` is an explicitly labeled, isolated illustrative collection; `/preview/share` previews the form. These examples never enter discovery, analytics, or the database.

To enable real accounts and publishing, complete [Supabase and deployment setup](docs/setup.md). All environment variables are documented in [.env.example](.env.example).

## Included

- Public discovery with shareable search/filter URLs, deterministic pagination, UUID gift detail routes, and seller redirects.
- The supplied Parizz logo, Hum’s green paper scenery and oversized yellow footer. A freestanding GSAP gift lifts and tilts toward the mouse, then unwraps on click or keyboard activation to reveal an Anime.js paper-cut celebration: a heart, book, coffee cup, headphones and stars. A separate link opens actual discoveries. Reduced motion disables hover movement and shows the opened result immediately. Filtered results open directly on the feed. Earlier generated artwork is archived with its [generation prompt](public/illustrations/README.md).
- Email/password accounts and Supabase Google, Facebook and Apple sign-in, compressed photo uploads, publishing, owner editing/deletion, private saved collections, and reports. Social providers require credentials in the Supabase dashboard; see [setup](docs/setup.md#google-facebook-and-apple-sign-in).
- Share 1–5 photos and an optional short video, choose a cover, and review an interactive gallery. Common video formats are automatically prepared as browser-compatible MP4, bounded to 30 seconds/20 MiB and validated before publication. Apply the [media migration](supabase/migrations/202612030001_gift_media.sql) and [video-format migration](supabase/migrations/202612130001_video_input_formats.sql); see [media setup](docs/setup.md#multiple-photos-and-short-video), including the native converter's hosting requirements.
- The sign-in page pairs the form with an Anime.js paper gift that blooms into flowers. It plays once, supports keyboard replay and shows a still illustration for reduced motion. The illustration stays out of the compact mobile form.
- Hero opening has a short anticipation squeeze, Anime.js ribbon untying and gifts fanning outward. Rewrapping gathers the pieces, reseats the lid and ties the ribbon again. Both directions preserve keyboard focus; reduced motion switches immediately between states.
- Anime.js uses native WAAPI transform animations for visible plant sway and paper-layer drift in the hero and footer. Whole plants move together, with lighter shadow treatments to improve scrolling. Each section has a pause/play control. Scenery stops offscreen and in hidden tabs, and stays static with reduced motion. Animation scopes are cleaned up on navigation.
- Database RLS, protected moderation columns, indexes, durable photo cleanup, distributed quotas, and idempotent submissions.
- Protected report review, hide/restore tools, operational status, and an administrative audit trail.

## Checks

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
# With the dev server running and Chrome installed:
npm.cmd run test:e2e
```

`npm test` runs actual PostgreSQL migrations/RLS tests in PGlite and provider contract/failure tests using controlled HTTP responses. Browser tests cover 390, 768, and 1440px screens. Set `CHROME_PATH` if Chrome is installed elsewhere, or `PARIZZ_TEST_URL` for another local URL.

See [verification and demo walkthrough](docs/verification.md) for the exact scope and remaining live-service checks. Provider configuration is not equivalent to a verified live connection.

## Structure

`app/` contains Server Component pages and bounded Route Handlers. `components/` holds interactive filters, forms and saves. `lib/gifts/` contains gift queries and authenticated actions; `lib/supabase/` holds database clients. Privileged modules are server-only. The maintained database types track the migrations in `supabase/migrations/`.

The original Next.js agent rules remain in `AGENTS.md`. Consult this installed Next.js version’s local guides before changing its APIs.
