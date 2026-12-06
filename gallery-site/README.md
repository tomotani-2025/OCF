# OCF Gallery (standalone)

A gallery-only companion site: browse photo/video albums by year. Separate
Netlify site and codebase from the main OCF website, but reuses the same
Supabase project (its own tables, so nothing here touches the main site's
data).

Modeled on the gallery at https://omotanicaringfoundation.com/OCF-Images,
rebuilt as: **Years → Albums → Photos/Videos**.

## Setup

1. **Database** — in the Supabase SQL editor, run [`database/schema.sql`](database/schema.sql).
   It creates `gallery_albums` and `gallery_media`, with RLS so anyone can
   view active albums but only a signed-in user can write.

2. **Storage buckets** — in Supabase Storage, make sure `images` and
   `videos` buckets exist and are **public**. This site uploads under the
   path prefix `gallery-site/<album_id>/...` inside each, so it can't
   collide with the main site's files there.

3. **Admin user** — in Supabase Auth, create the one admin account (email +
   password) that will sign in at `/admin.html`.

4. **Netlify site** — create a new Netlify site pointed at this GitHub repo,
   with **Base directory** set to `gallery-site`. That makes `netlify.toml`
   in this folder (publish = `site`, functions = `netlify/functions`) take
   effect for just this site.

5. **Environment variables** (Netlify site settings → Environment):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY` — service role key, used only by the
     `get-upload-url` function to sign storage uploads.

## Structure

- `site/index.html` — list of years
- `site/year.html?year=2026` — albums for that year
- `site/album.html?slug=...` — photo/video grid with a lightbox
- `site/admin.html` — sign in, create albums per year, upload/delete media
- `netlify/functions/get-upload-url.js` — signs direct-to-Supabase-Storage
  uploads so large videos skip Netlify's function body-size limit
- `database/schema.sql` — table + RLS definitions

## Notes

- Images and videos always go to Supabase Storage, never into this repo —
  the same rule as the main OCF site.
- The first photo uploaded to an album is used as its cover image on the
  year page; delete `cover_url` on the album row to pick a new one.
