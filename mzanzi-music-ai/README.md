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
Real AI audio generation is prepared but is not active until the Supabase Edge Function is deployed and the Mureka API secret is configured. The Generate action does not deduct Mzanzi platform credits. Mureka API usage is billed separately by Mureka. Never put the Mureka key in browser code. Confirm your Mureka API account permits your intended multi-user commercial service before launch.

## Hosting
https://fullgospelbethelfamily.github.io/world-wave-music-distribution/mzanzi-music-ai/


## Mureka voice-to-instrumental backend

The secure Edge Function source is at `../supabase/functions/mureka-voice-beat/index.ts`. It verifies the signed-in Supabase user, uploads the artist's MP3/M4A vocal to Mureka, requests an `Instrumental` track, and checks task status. The API key stays server-side.

Deploy from a machine with the Supabase CLI and access to this project:
```sh
supabase login
supabase link --project-ref dkhhpqabwnytjhmajpmy
supabase secrets set MUREKA_API_KEY=YOUR_MUREKA_API_KEY
supabase functions deploy mureka-voice-beat
```
Do not commit the key or paste it into `config.js`. Configure it only as the Supabase Edge Function secret. The function expects the existing Supabase project environment variables `SUPABASE_URL` and `SUPABASE_ANON_KEY`.

The current browser recording format on Chrome/Android is WebM, while the Mureka upload endpoint accepts MP3 or M4A. Until browser-side conversion is added, artists must upload an MP3/M4A vocal to generate a backing track. Upload limit: 10 MB.

Mureka API references:
- File upload: https://platform.mureka.ai/docs/api/operations/post-v1-files-upload.html
- Track generation: https://platform.mureka.ai/docs/api/operations/post-v1-track-generate.html
- Task status: https://platform.mureka.ai/docs/api/operations/get-v1-song-query-%7Btask_id%7D.html
