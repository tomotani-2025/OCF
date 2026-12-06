-- =====================================================
-- Page Text Blocks Table
-- Omotani Caring Foundation
-- Stores editable text blocks for the Home, Honor and
-- Memory, News + Updates, and Contact Us pages.
-- Run this script in Supabase SQL Editor
-- =====================================================

CREATE TABLE IF NOT EXISTS page_text_blocks (
    id TEXT PRIMARY KEY,       -- e.g. 'home_hero_headline'
    page TEXT NOT NULL,        -- 'home' | 'honor' | 'news' | 'contact'
    label TEXT NOT NULL,       -- Admin-facing label, e.g. "Hero Headline"
    content TEXT,              -- The editable text
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_page_text_blocks_page ON page_text_blocks(page);
CREATE INDEX IF NOT EXISTS idx_page_text_blocks_sort ON page_text_blocks(sort_order);

ALTER TABLE page_text_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on page_text_blocks"
    ON page_text_blocks FOR SELECT
    USING (true);

CREATE POLICY "Allow public write access on page_text_blocks"
    ON page_text_blocks FOR ALL
    USING (true)
    WITH CHECK (true);

DROP TRIGGER IF EXISTS update_page_text_blocks_updated_at ON page_text_blocks;
CREATE TRIGGER update_page_text_blocks_updated_at
    BEFORE UPDATE ON page_text_blocks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Seed data (matches the text currently hard-coded on
-- each page). Safe to re-run: existing rows are left
-- alone.
-- =====================================================

INSERT INTO page_text_blocks (id, page, label, content, sort_order) VALUES
-- Home page
('home_hero_headline', 'home', 'Hero Headline', 'The Omotani Caring Foundation is used to support specific charitable, educational, medical, conservation, scientific and humanitarian purposes.', 0),
('home_welcome_text', 'home', 'Welcome Paragraph', 'We collaborate with caring supporters to address the needs and projects that are identified by local people in the USA and specific regions of the world. When directly asked by individuals we may provide caring citizens, who reside in the United States of America, with an easy, legal and trustworthy process to donate and support deserving children and families.', 1),
('home_offering_text_1', 'home', 'Offering Text 1', 'We do NOT actively solicit donations. We personally fund over 95% of the OCF projects and activities.', 2),
('home_offering_text_2', 'home', 'Offering Text 2', '100% of ALL funds donated by family, friends and others are transferred and used to complete the designated project(s).', 3),
('home_clients_intro', 'home', 'Get Involved Intro', 'We encourage you to become involved with our projects by giving of your time and talents. Again, we do not actively solicit funding for our projects.', 4),
('home_clients_outro', 'home', 'Get Involved Outro', 'The trustees independently and personally pay for all administrative, accounting and legal fees.', 5),
('home_quote_text', 'home', 'Quote Text', '"If you can''t feed a hundred people, then feed just one."', 6),
('home_quote_attribution', 'home', 'Quote Attribution', '- Mother Teresa', 7),
('home_batwa_title', 'home', 'Batwa Farms Section Title', 'Batwa Farms - Food Independence', 8),

-- Honor and Memory page
('honor_page_title', 'honor', 'Page Title', 'Honor and Memory', 0),
('honor_intro_text', 'honor', 'Intro Paragraph', 'We honor and remember those who have touched our lives and made a lasting difference in the world. Their spirit of compassion and generosity continues to inspire our work.', 1),

-- News + Updates page
('news_page_title', 'news', 'Page Title', 'News + Updates', 0),
('news_page_subtitle', 'news', 'Page Subtitle', 'Latest updates from our projects and communities.', 1),

-- Contact Us page
('contact_page_title', 'contact', 'Page Title', 'Contact Us', 0),
('contact_intro_heading', 'contact', 'Intro Heading', 'Visit and Experience', 1),
('contact_intro_text_1', 'contact', 'Intro Paragraph 1', 'It is possible to visit several schools, Batwa families and settlements and the Rafiki Memorial Wildlife Conservation center when you are in Bwindi for purposes of trekking to be among the mountain gorillas in Bwindi Impenetrable National Forest Park [Uganda]. The local rangers and porters will make your trek in the forest enjoyable and amazing!', 2),
('contact_intro_text_2', 'contact', 'Intro Paragraph 2', 'Children, families, teachers and schools exist in the most remote villages everywhere in our world. We encourage visitors to spend time with the children….they are our future!', 3),
('contact_feature_heading', 'contact', 'Feature Heading', 'Natural Habitat Adventures', 4),
('contact_feature_text_1', 'contact', 'Feature Paragraph 1', 'US Travel companies such as Natural Habitat Adventures [Boulder, Colorado] support local children with ongoing conservation and sustainability initiatives!', 5),
('contact_feature_text_2', 'contact', 'Feature Paragraph 2', 'Nat Hab offers amazing treks to be among the mountain gorillas of Bwindi and can also introduce you to the local people.', 6),
('contact_feature_text_3', 'contact', 'Feature Paragraph 3', 'Natural Habitat also offers the most unique small group adventure experiences throughout the world. When you travel with Nat Hab you support our natural environment, sustainability, endangered wildlife and most of all local children and families.', 7),
('contact_videos_heading', 'contact', 'Videos Heading', 'Videos from Bwindi, Uganda', 8),
('contact_videos_text', 'contact', 'Videos Paragraph', 'Click on the links below and use FULL SCREEN to view the videos of Bwindi, Uganda.', 9),
('contact_form_heading', 'contact', 'Form Heading', 'Contact the Omotani Caring Foundation', 10),
('contact_form_text', 'contact', 'Form Paragraph', 'We welcome your questions, suggestions and support.', 11)
ON CONFLICT (id) DO NOTHING;
