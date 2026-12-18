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

## AI generation status
AI music generation is intentionally not connected at this stage. The website's artist accounts, recording workspace, vocal tools, manual mastering and project backup features can be developed and tested independently. No provider API key is required for the current website preview, and no generation credits are charged.

## Hosting
https://bookingmzansifinest-netizen.github.io/world-wave-music-distribution/mzanzi-music-ai/
