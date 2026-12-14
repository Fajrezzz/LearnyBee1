# LearnyBee

LearnyBee is a responsive learning and small-business workspace prototype, with separate Pelajar/Mahasiswa and UMKM modes.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
# Set the Supabase project URL and public publishable/anon key in .env.local
npm run dev
```

If Supabase environment values are absent, sign-in and registration stay unavailable; the app does not create local demo credentials.

## Authentication, profiles, and privacy

- Supabase Auth handles sign-up, sign-in, sign-out, password recovery, and email changes. The linked project's sign-up configuration requires email confirmation; end-to-end delivery of confirmation and recovery emails still depends on the project's mail settings and a real inbox.
- `public.profiles` stores each account's display name, mode, language, and app progress. Row-level security restricts profile reads and writes to the owning authenticated user. Atomic updates use the `patch_my_profile` RPC, which validates account fields and accepts only profile keys used by the app.
- Database migrations are versioned in `supabase/migrations/`. They create the profile table and policies, the atomic patch RPC, and the least-privilege field/permission hardening. The linked Supabase project was checked for the expected migration history, schema, RLS policies, RPC, and active account-deletion function. Real sign-up, recovery-email, profile-save, and account-deletion flows still need to be exercised with an authorized test account/inbox before claiming end-to-end verification.
- Account deletion is requested from **Settings → Delete account** and handled by the server-side `delete-account` Edge Function. Its service-role secret must remain server-side. Never expose it in browser code or any `VITE_` variable.
- Only the public browser key belongs in `VITE_SUPABASE_ANON_KEY`. Never put a service-role key in the frontend or commit `.env.local`.
- When an authenticated email matches an older LearnyBee local profile, available legacy progress is imported only into empty/default cloud fields; existing cloud values take precedence. The old local profile is removed after profile loading succeeds.
- The browser keeps an authentication session and language preference. Clearing browser data signs the current browser out but does not delete the cloud profile; use **Settings → Delete account** for that request.
- Study Summary runs a deterministic extractive summarizer in the browser for pasted text, TXT files, and text-selectable PDFs. Source text is not uploaded or saved to the profile; notes can be downloaded as a TXT file. YouTube captions must be pasted manually, and scanned PDFs need OCR (not included).

## Browser install and offline behavior

- The web app manifest, brand-derived app icons, and production-only service worker enable installation where the browser supports it. Installation/service workers require HTTPS (or a local development origin).
- The service worker keeps only the localized offline fallback page and LearnyBee logo in Cache Storage. It does not cache API responses, account/session data, or progress.
- Offline mode is intentionally limited to a clear reconnect screen; signing in, loading uncached app features, and saving progress to Supabase require a network connection. It is not a full offline workspace.

## Prototype notes

- Tutor Bee replies, page-translation previews, contact submission, sample transactions/business costs, and mock-test questions are illustrative/local examples; they are not connected to an AI provider or message-delivery service. Study Summary is a local extractive tool rather than an AI-generated summary.
- UTBK charts use recorded practice results only. Insufficient results or unmeasured subtests are shown without fabricated scores.
- Example company/contact details and the Business Academy case study are academic illustrations, not verified company results.

## Suggested academic demonstration

1. Open `https://learnybee1.vercel.app` and register with an email inbox you can access; the current Auth configuration requires email confirmation.
2. Choose **Pelajar/Mahasiswa**, select a learning path, finish a lesson, and show that progress, activity, and XP remain after reloading or signing in again.
3. Open **Perkembangan UTBK**, record a target, then submit a sample tryout to show saved results. Explain that these are practice records, not official exam predictions.
4. Switch to **UMKM** from account settings; add or edit income and expense transactions and show the updated bookkeeping totals.
5. Use the language picker to demonstrate the six supported interface locales and open **Privasi** to review the cloud-data explanation.
6. In **Ringkas Materi**, paste notes or upload a TXT/searchable PDF, review the local extractive summary, then download it. For YouTube, paste the transcript; captions are not fetched automatically.

Tutor responses, contact submission, and some study materials remain illustrative prototype features rather than connected AI or messaging services. Study Summary is processed locally and does not upload source text. There is no real payment flow.

## Checks

```bash
npm test
npm run build
```
