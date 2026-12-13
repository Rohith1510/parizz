# Setup and deployment

Use Node.js 24 LTS and `npm ci`. The lockfile records Next 16.4.6, React 19.3.0, Tailwind 4.3.3, Supabase JS 2.119.2, Supabase SSR 0.12.7, Zod 4.6.7 and Sharp 0.35.5. This repository intentionally preserves the existing Cache Components and Turbopack setup.

## Supabase

1. Create a Supabase project, or start a local stack with the Supabase CLI and Docker (`supabase start`). Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and the server-only `SUPABASE_SECRET_KEY`. A legacy service-role key also works as the secret value. Never prefix the secret with `NEXT_PUBLIC_`.
3. Link and apply all migrations in timestamp order:

   ```text
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   ```

   For the local stack, `supabase db reset` applies migrations to the local database. It resets local data, so use it only on your local development stack. Alternatively, run each migration in timestamp order in the hosted SQL editor. Existing installations should apply both new cleanup migrations in order: `202611290001_remove_external_ai.sql` and `202611290002_remove_experiments.sql`. They delete retired caches, delivery logs and experiment data, preserving gifts and accounts. Never run a reset against a production project.

4. The migration creates the `gift-photos` public bucket, with an enforced 300 KiB WebP limit, ownership paths, RLS, profile creation trigger, search indexes, protected column grants and privileged RPCs. No production gifts are seeded.
5. Generate separate random 32-byte values for `PARIZZ_COOKIE_SECRET` and `CRON_SECRET`. The cookie secret signs the short-lived login abuse-protection cookie; keep it stable across deployed instances.

The SSR client uses the public project key and request cookies. `proxy.ts` refreshes verified claims, forwards refreshed cookies into the request, and preserves response cookies. Mutations authenticate again. Session reads never use `getSession()` as an authorization decision. See the [current Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client).

## Email and password sign-in

Enable the Email provider in Supabase Auth. Parizz uses email and password for sign-in and account creation, with an eye icon for password visibility and a password reset flow. Passwords are sent only to Supabase Auth through Server Actions; they are never stored in Parizz tables or analytics.

For immediate account creation without email delivery, open Authentication → Sign In / Providers → Email and turn **Confirm email off**. Email addresses are then unverified. This dashboard setting cannot be changed by the public application. Keep email/password signups enabled. If you previously enabled custom SMTP with empty credentials, disable that incomplete SMTP configuration.

If Confirm email remains enabled, Parizz displays a confirmation message after signup and signs in only after confirmation. Configure SMTP for delivery to real users. Password recovery always needs working email delivery, including for older email-code accounts that do not yet have a password.

Set the Auth Site URL to NEXT_PUBLIC_APP_URL and allow local and production `/auth/confirm` callback URLs. The app exchanges PKCE codes, and also accepts signup/email token-hash links. For custom templates use:

- Confirmation: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
- Password recovery: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`

Default PKCE links use the app-provided callback URL, including its recovery marker and intended destination. Reset links open a new-password form; authenticated Supabase authorization protects password updates. Use at least eight characters or your stricter configured Supabase password policy.

Use two test accounts and an incognito session for live acceptance checks in verification.md. Email, passwords and credentials are excluded from application analytics.

## Google, Facebook and Apple sign-in

Parizz includes “Continue with Google”, “Continue with Facebook” and “Continue with Apple” on sign-in and signup. These use Supabase's cookie-based PKCE flow and return shoppers to their intended page. No extra auth package is needed. Provider credentials belong in Supabase, not in `.env.local` or client code. Email/password remains available independently.

1. Open [Supabase Authentication → Sign In / Providers](https://supabase.com/dashboard/project/_/auth/providers). Select your project and enable each provider you have configured.
2. In [URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration), set Site URL to `NEXT_PUBLIC_APP_URL`. Allow `http://localhost:3000/auth/confirm**` for development and `https://YOUR-DOMAIN/auth/confirm**` for production, so the callback can carry `flow=oauth` and `next`. Use only your exact application hosts, not a wildcard host. Remove the development entry if it is no longer needed.
3. Copy the **Supabase provider callback URL** shown in the provider panel, normally `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`. All three provider consoles use this URL. It is different from Parizz's `/auth/confirm` URL: provider → Supabase → Parizz.

| Provider | Credentials and configuration |
| --- | --- |
| Google | In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure branding/audience and create an OAuth client of type **Web application**. Add `http://localhost:3000` and your production origin as authorized JavaScript origins. Add the Supabase provider callback as an authorized redirect URI. Copy the client ID and secret into Supabase's Google provider. While the consent app is in Testing, add your test users; complete Google's publishing requirements before public launch. [Official guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). |
| Facebook | Create an app at [Meta for Developers](https://developers.facebook.com/apps/), configure Facebook Login and add the Supabase callback under **Valid OAuth Redirect URIs**. Enable `email` and `public_profile` permissions for Authentication and Account Creation. Copy the App ID and App Secret into Supabase's Facebook provider. Development-mode login is restricted to app roles/test users; complete Meta's required configuration and release/review steps for public use. [Official guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook). |
| Apple | Use an [Apple Developer account](https://developer.apple.com/account/). Enable Sign in with Apple on an App ID, create an associated **Services ID** for the website and register your Supabase domain and callback URL. Create a signing key, then use the secret generator in Supabase's guide to generate the client secret from the Team ID, Key ID and `.p8` signing key. Put the Services ID first in Supabase's Apple client IDs and save the generated secret there. Renew the secret at least every six months. Keep the `.p8` file private. [Official guide and secret generator](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple). |

The app checks Supabase's public provider settings before redirecting. A disabled provider or service failure produces a local message and preserves email/password input. Cancelling provider consent returns to sign-in with the intended destination intact. Provider error descriptions and tokens are never displayed or logged by Parizz. There are no Google/Facebook/Apple API secrets to add to the app's environment.

Live acceptance: enable a provider, sign out, open `/sign-in?next=%2Fsaved`, choose that provider, consent and confirm you land on `/saved`. Reload to verify the session persists; sign out to confirm it is cleared. Repeat from an incognito window for a new account and check the account page's display name (Apple may not supply one; users can edit it). Also cancel consent and confirm retry works. These checks need credentials and a real provider account; local contract tests cannot verify provider-console configuration.

## Administrators

After the intended administrator signs in once, use the trusted Supabase SQL editor:

```sql
insert into public.admin_members(user_id)
values ('THE-AUTH-USER-UUID') on conflict do nothing;
```

Only a trusted database operator or service-role process can manage this table. Profile fields and user-supplied auth metadata never grant administration. `/admin` and every privileged action recheck membership. Hide/restore uses an authorized database RPC with an atomic audit record.

## Photos and scheduled maintenance

Apply `supabase/migrations/202612140001_gift_categories_optional_links.sql` before deploying the updated share form. It allows gifts without a source link and accepts the broader categories alongside existing tags. Existing posts and links stay readable, and former tag filters match their new categories. Use a public shop, maker, social profile or Maps link when available, and enter the name of the maker or place for an offline find.

Apply `supabase/migrations/202612140002_optional_gift_note.sql` before publishing with the optional gift note. Contributors choose a commercial disclosure explicitly, and existing posts without one remain marked as having no disclosure provided.

### Multiple photos and short video

Apply `supabase/migrations/202612030001_gift_media.sql` after the earlier migrations, using `supabase db push` or the Supabase SQL editor. It adds ordered extra photos and an optional video to gifts, creates the two video buckets and extends upload/deletion leases. Existing covers and posts are preserved. Browsing and single-photo publishing/editing continue to work before this migration; attaching additional photos or video requires it. The repository's API keys cannot apply SQL migrations, so this migration has not been applied to the hosted project by the agent.

Apply `supabase/migrations/202612130001_video_input_formats.sql` after the media migration to allow additional video formats into private quarantine. This updates only the private bucket's MIME allowlist; existing gifts, public video rules and ownership policies are preserved. This migration has not been applied to the hosted project by the agent.

Each find supports **1–5 photos** and **one optional video**, no more than **30 seconds and 20 MiB**. The picker accepts common phone and desktop formats, including MP4, MOV, WebM, MKV, AVI, M4V and 3GP. The server converts containers/codecs that need it to H.264/AAC MP4, resizing within 1280px and stripping metadata during conversion. Already-compatible MP4 files pass through validation without re-encoding or metadata stripping. Corrupt, encrypted, audio-only and unreadable clips are rejected with a retry message. Local preview depends on browser codec support; a preview failure does not remove the attachment. The first photo is the feed cover, and “Make cover” reorders the gallery. Images still use the 300 KiB WebP bucket and compression flow below.

Video transfer goes directly to a scoped signed URL in the **private `gift-video-uploads` bucket**, avoiding deployment request-body limits. Non-MP4 input uses `application/octet-stream` only in that private bucket. The server authenticates `/api/videos`, validates or converts the actual bytes, and inspects the final MP4 tracks, duration, dimensions and codecs with MP4Box.js before uploading to public `gift-videos`. The public bucket still accepts only MP4, and only server-held credentials can write there. Publishing checks the contributor's ownership and finalized upload lease in PostgreSQL; a client cannot attach a quarantined or another person's video. Six uploads and six conversions per account per hour are enforced through PostgreSQL. Setup needs no new application secrets. Ensure the project's global Storage upload limit permits 20 MiB and its CORS policy permits your application origin for signed PUT uploads.

Conversion runs in the Node.js runtime using the platform binary from `@seankit/ffmpeg` 9.0.2. Install optional dependencies normally (`npm ci`, without `--omit=optional`); build on the deployment OS/architecture. `next.config.ts` traces the native executable and its package files into `/api/videos`. The host must allow subprocesses, temporary files and up to 180 seconds per request; each conversion has a 90-second timeout, two encoding threads and a 20 MiB output ceiling. Input demuxers and protocols are restricted, and server-created temporary directories are removed on success or failure. Conversion rejects overlong clips rather than silently trimming them. Confirm the function's traced bundle fits your host's limit (the Linux x64 binary is approximately 174 MB). On a managed Node host, `FFMPEG_PATH` can instead point to a maintained system FFmpeg executable. Keep FFmpeg patched. Redistributing the bundled GPL executable requires preserving its license/build information and the matching-source obligations described in the [package's upstream documentation](https://github.com/seansongx/ffmpeg-npm). Check deployment-specific limits before enabling conversion for real users.

The form preserves completed photos and text when later uploads fail; retry by selecting the failed files again. Video checks keep the previous clip until a replacement succeeds. Removing attachments or deleting a gift queues durable cleanup. Quarantine deletion waits three hours so the two-hour signed token has expired; abandoned uploads are claimed after 24 hours. The existing scheduler handles all three buckets. Public video URLs are built centrally in `lib/photos.ts`; detail pages load the video player only after a shopper selects it, and feeds keep showing a single cover photo.

The form uses one **“Add photos or video”** picker. Select photos and a video together or add them in separate selections; they appear in one attachment list. Remove the current video before choosing a replacement. The picker remains available after five photos so a video can still be added, and is disabled only while uploading or when both limits are reached. A selection that exceeds a limit or contains unsupported files is rejected before uploads begin. Detailed format and permission guidance is available under **“File guidelines”**. Empty upload/status messages reserve no space. Recipient and occasion use Radix Select; the date picker uses Radix Popover and DayPicker, styled with the existing Hum tokens. Dates remain ISO calendar dates in India time and future dates are disabled. This interface update needs no new database migration or configuration.

Click the cover or any attachment thumbnail to inspect it before publishing. Photos open uncropped in a responsive modal; video thumbnails open a player with paper controls for play/pause, seeking and mute. Previous/next buttons and arrow keys move between attachments. Escape, the close button or the backdrop dismisses the viewer, stops playback and returns focus to the clicked thumbnail. The viewer preserves form input and attachment order. This preview interface needs no additional SQL migration.

For an account-free UI demo, open `/preview/share`, choose local photos/video and change the cover. Click individual attachments to inspect them; there is no separate gallery-preview button in the form. The calendar's month and year buttons open compact grids inside the same popup. Years are paginated twelve at a time, with access back to 1900; browsing months/years does not change the saved date until a day is selected. These files use temporary browser object URLs and are never uploaded or published; they are revoked when the preview unmounts. The form is clearly labeled as a preview. After migration, verify real uploads with an account, publish from that account and open the gift in an anonymous session to test its gallery, video controls, editing/removal and scheduled cleanup.

Uploads go through `/api/photos`. Both the browser and server validate type and size; the server decodes the image, rejects unsupported formats and oversized pixel counts, strips metadata, rotates/resizes within 1200px, and writes WebP targeting 150–250 KB when useful. Small photographs stay smaller. The bucket enforces the 300 KiB ceiling. Database rows contain paths, constructed into URLs centrally in `lib/photos.ts`.

Configure an authenticated external scheduler to send **POST `/api/cron` every 15 minutes** with `Authorization: Bearer <CRON_SECRET>`. Store that header in the scheduler’s secret store; do not put it in the URL. The worker queues up to 50 upload leases older than 24 hours, removes up to 50 queued images, and prunes expired quota records. Expired upload leases are claimed under row locks so cleanup cannot race a publication into a broken image. Database deletion and photo replacement enqueue image deletion transactionally. Failed deletions remain queued.

Do not skip the scheduler: abandoned uploads and failed photo deletions otherwise remain pending. Supabase Storage public objects may remain in CDN caches after deletion; original object deletion is retried by the queue.

## Deploy

### Renaming an existing installation

Use `PARIZZ_COOKIE_SECRET` for the signed abuse-protection cookie. The local environment key has been renamed while retaining its value. Existing deployments can keep the previous `PARIS_COOKIE_SECRET` temporarily; the application accepts it as a fallback. Supabase account/session cookies and existing gift data are unchanged. Historical migration filenames and database trigger identifiers retain their original names because they are already part of the migration history.

Update the public project/app display name to **Parizz** in your hosting dashboard, Supabase project settings and Google/Meta/Apple provider consoles as applicable. This repository cannot change those external account settings. Callback URLs need changing only if the application's domain changes; keep `NEXT_PUBLIC_APP_URL`, Supabase redirect allowlists and provider callbacks consistent.

The local Supabase configuration now uses project ID `parizz`. If you already have a local CLI database with the previous project ID, retain that ID in `supabase/config.toml` to reuse its existing volumes, or back up and migrate its data before starting a differently named stack. The hosted Supabase project URL and credentials are unchanged.

Deploy as a Node.js Next.js application (for example Vercel or a Node container), not a static export. Add the environment values before building. Set `NEXT_PUBLIC_APP_URL` to the exact HTTPS origin: API mutations enforce it. Ensure the runtime can execute Sharp and reach Supabase only over HTTPS.

```text
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

For multi-instance self-hosting, also set a shared `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` and configure the reverse proxy’s body limit to accommodate an 8 MiB photo plus multipart overhead. Quotas and idempotency are stored in PostgreSQL, so they work across instances. JSON and multipart Route Handlers impose streaming byte limits even when Content-Length is absent.

Apply database migrations before rolling out dependent code. Supabase is a separate service; this implementation does not provision a project or email sender without credentials. A private `admin_members` row, and the scheduler must be configured explicitly.
