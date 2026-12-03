# Application services

Parizz uses Supabase for PostgreSQL data, authentication and image storage. Discovery always uses the published gift feed; the manual gift finder is available at /finder. No remote feature-flag service, experiment assignment, browsing analytics, translation API or operational webhook is used.

Configure the Supabase variables in .env.example and follow setup.md. PARIZZ_COOKIE_SECRET signs a one-day, HttpOnly login abuse-protection cookie. It does not measure browsing or gift actions. Authentication sessions use Supabase's own cookies. CRON_SECRET authenticates photo cleanup and expired quota maintenance.

Old experiment cookies are cleared when the browser next visits the app. The new cleanup migrations remove retired data without altering gifts, accounts, saves, reports or storage. Apply them in timestamp order; the updated app works while those obsolete tables still exist.
