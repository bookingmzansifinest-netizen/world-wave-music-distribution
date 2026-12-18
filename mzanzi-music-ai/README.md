# Mzanzi Music AI

A South African AI music creation website with artist accounts, a launch-based free trial and a monthly free tier.

## Artist access rules
- The seven-day trial starts for all artists on the platform's official launch date (not on each artist's registration date).
- During those seven days: 10 song-generation credits and downloads enabled.
- After the trial: 2 free generations per calendar month; artists can listen online when tracks are generated, but downloads require an active paid subscription.
- Paid subscriptions and billing are not active yet.

## Current implementation
- Responsive music creation interface with South African genres, languages, vocals, mood, tempo and duration.
- Supabase artist registration, login and session restore.
- Artist dashboard showing launch/trial status, remaining credits and download entitlement.
- Supabase credit usage, subscription placeholders and private per-user song-job records protected by RLS.
- Database RPCs enforce the trial and monthly free-credit limits server-side.

## Launch control
The platform launch timestamp is intentionally unset in `public.mzanzi_platform_settings.trial_launch_at`. This means artists can register before launch, but the seven-day trial does not start until the official launch timestamp is set.

When ready, set it once in the Supabase SQL editor:
```sql
update public.mzanzi_platform_settings
set trial_launch_at = now(), updated_at = now()
where id = true;
```
Run that only on the actual public launch date. It starts the same seven-day trial for all artists.

## Not yet active
Real AI audio generation, audio streaming, downloads, paid subscriptions and payment processing are not yet connected. The current Generate action deliberately does not consume credits while the generation provider is disconnected. Do not enter provider secrets in browser code. Connect an AI provider only after its terms expressly allow a customer-facing, multi-user music-generation service.

## Hosting
https://fullgospelbethelfamily.github.io/world-wave-music-distribution/mzanzi-music-ai/
