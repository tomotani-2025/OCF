/**
 * Supabase client for the OCF Gallery site.
 * Same Supabase project as the main OCF site, separate tables
 * (gallery_albums, gallery_media) so nothing here can affect it.
 */

const SUPABASE_URL = 'https://wafdatyvcgimpsetelyb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndhZmRhdHl2Y2dpbXBzZXRlbHliIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU0OTY2NjcsImV4cCI6MjA4MTA3MjY2N30.khU-SsaThjovP0H29DWHuxBraiYS0YWY2c8rTEEir4o';

function getAuthToken() {
    try {
        const session = localStorage.getItem('ocf_gallery_session');
        if (session) {
            const parsed = JSON.parse(session);
            if (parsed.access_token) return parsed.access_token;
        }
    } catch (e) {
        // ignore
    }
    return SUPABASE_ANON_KEY;
}

const supabase = {
    async query(table, options = {}) {
        let url = `${SUPABASE_URL}/rest/v1/${table}`;
        const params = new URLSearchParams();

        if (options.select) params.set('select', options.select);
        if (options.eq) {
            Object.entries(options.eq).forEach(([col, val]) => params.set(col, `eq.${val}`));
        }
        if (options.order) params.set('order', options.order);
        if (options.limit) params.set('limit', options.limit);

        const queryString = params.toString();
        if (queryString) url += '?' + queryString;

        const response = await fetch(url, {
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${getAuthToken()}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error(`Query failed: ${response.statusText}`);
        return response.json();
    },

    async insert(table, data) {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
            method: 'POST',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${getAuthToken()}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Insert failed');
        }
        return response.json();
    },

    async update(table, data, filters) {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([col, val]) => params.set(col, `eq.${val}`));

        const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params.toString()}`, {
            method: 'PATCH',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${getAuthToken()}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Update failed');
        }
        return response.json();
    },

    async delete(table, filters) {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([col, val]) => params.set(col, `eq.${val}`));

        const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params.toString()}`, {
            method: 'DELETE',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${getAuthToken()}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Delete failed');
        }
        return true;
    }
};

const albumsAPI = {
    async getAll() {
        return supabase.query('gallery_albums', { select: '*', order: 'year.desc,sort_order.asc' });
    },
    async getByYear(year) {
        return supabase.query('gallery_albums', { select: '*', eq: { year }, order: 'sort_order.asc' });
    },
    async getBySlug(slug) {
        const rows = await supabase.query('gallery_albums', { select: '*', eq: { slug } });
        return rows[0] || null;
    },
    async getById(id) {
        const rows = await supabase.query('gallery_albums', { select: '*', eq: { id } });
        return rows[0] || null;
    },
    async create(album) {
        const rows = await supabase.insert('gallery_albums', album);
        return rows[0];
    },
    async update(id, data) {
        return supabase.update('gallery_albums', data, { id });
    },
    async delete(id) {
        return supabase.delete('gallery_albums', { id });
    }
};

const mediaAPI = {
    async getByAlbum(albumId) {
        return supabase.query('gallery_media', { select: '*', eq: { album_id: albumId }, order: 'sort_order.asc' });
    },
    async create(item) {
        const rows = await supabase.insert('gallery_media', item);
        return rows[0];
    },
    async delete(id) {
        return supabase.delete('gallery_media', { id });
    }
};

function publicUrl(bucket, path) {
    return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

function mediaUrl(item) {
    return publicUrl(item.bucket || 'images', item.storage_path);
}
