-- OCF Gallery (standalone) schema
-- Separate tables in the same Supabase project as the main OCF site.
-- Run this once in the Supabase SQL editor.

CREATE TABLE IF NOT EXISTS gallery_albums (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    cover_url TEXT,                   -- full public URL of the cover image (copied from a gallery_media row)
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gallery_media (
    id SERIAL PRIMARY KEY,
    album_id INTEGER NOT NULL REFERENCES gallery_albums(id) ON DELETE CASCADE,
    bucket VARCHAR(20) NOT NULL DEFAULT 'images' CHECK (bucket IN ('images', 'videos')),
    storage_path TEXT NOT NULL,       -- e.g. "gallery-site/3/img_0001.jpg"
    media_type VARCHAR(10) NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
    caption TEXT,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gallery_albums_year ON gallery_albums(year);
CREATE INDEX IF NOT EXISTS idx_gallery_albums_slug ON gallery_albums(slug);
CREATE INDEX IF NOT EXISTS idx_gallery_albums_active ON gallery_albums(is_active);
CREATE INDEX IF NOT EXISTS idx_gallery_media_album_id ON gallery_media(album_id);
CREATE INDEX IF NOT EXISTS idx_gallery_media_sort_order ON gallery_media(sort_order);

CREATE OR REPLACE FUNCTION gallery_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_gallery_albums_updated_at ON gallery_albums;
CREATE TRIGGER trg_gallery_albums_updated_at
    BEFORE UPDATE ON gallery_albums
    FOR EACH ROW EXECUTE FUNCTION gallery_set_updated_at();

DROP TRIGGER IF EXISTS trg_gallery_media_updated_at ON gallery_media;
CREATE TRIGGER trg_gallery_media_updated_at
    BEFORE UPDATE ON gallery_media
    FOR EACH ROW EXECUTE FUNCTION gallery_set_updated_at();

-- Row Level Security: anyone can read active albums/media; only a signed-in
-- (admin) user can create/edit/delete. There is only ever one admin account
-- for this site, so "authenticated" is treated as "admin".
ALTER TABLE gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_media ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read active albums" ON gallery_albums;
CREATE POLICY "public read active albums" ON gallery_albums
    FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "admin full access albums" ON gallery_albums;
CREATE POLICY "admin full access albums" ON gallery_albums
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "public read media" ON gallery_media;
CREATE POLICY "public read media" ON gallery_media
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "admin full access media" ON gallery_media;
CREATE POLICY "admin full access media" ON gallery_media
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Storage buckets `images` and `videos` must exist in Supabase Storage
-- (Storage > Create bucket, both set to Public). This site uploads under
-- the path prefix `gallery-site/<album_id>/<filename>` inside each bucket,
-- so it never collides with files the main OCF site stores there.
