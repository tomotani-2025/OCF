/**
 * Auth module for the OCF Gallery admin page.
 * Uses Supabase Auth (same project as the main OCF site).
 * Requires supabase-client.js to be loaded first.
 */

const authAPI = {
    getSession() {
        const session = localStorage.getItem('ocf_gallery_session');
        if (!session) return null;
        try {
            const parsed = JSON.parse(session);
            if (parsed.expires_at && new Date(parsed.expires_at * 1000) < new Date()) {
                localStorage.removeItem('ocf_gallery_session');
                return null;
            }
            return parsed;
        } catch {
            return null;
        }
    },

    setSession(session) {
        if (session) {
            localStorage.setItem('ocf_gallery_session', JSON.stringify(session));
        } else {
            localStorage.removeItem('ocf_gallery_session');
        }
    },

    getUser() {
        return this.getSession()?.user || null;
    },

    isLoggedIn() {
        return !!this.getSession();
    },

    async signIn(email, password) {
        const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: { 'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error_description || data.msg || 'Sign in failed');
        }

        this.setSession(data);
        return data;
    },

    async signOut() {
        const session = this.getSession();
        if (session?.access_token) {
            try {
                await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_ANON_KEY,
                        'Authorization': `Bearer ${session.access_token}`,
                        'Content-Type': 'application/json'
                    }
                });
            } catch (e) {
                // ignore network errors on logout
            }
        }
        this.setSession(null);
    }
};
