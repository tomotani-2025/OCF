/**
 * Admin logic for the OCF Gallery site: login, create/delete albums,
 * upload photos/videos into an album, delete media, set cover image.
 */

const API_BASE = '/.netlify/functions';

function slugify(text) {
    return text.toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function escapeHtmlAdmin(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
}

function showLogin() {
    document.getElementById('login-view').style.display = 'block';
    document.getElementById('dashboard-view').style.display = 'none';
}

function showDashboard() {
    document.getElementById('login-view').style.display = 'none';
    document.getElementById('dashboard-view').style.display = 'block';
    loadAlbums();
}

document.getElementById('login-btn').addEventListener('click', async () => {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    errorEl.style.display = 'none';

    try {
        await authAPI.signIn(email, password);
        showDashboard();
    } catch (e) {
        errorEl.textContent = e.message;
        errorEl.style.display = 'block';
    }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
    await authAPI.signOut();
    showLogin();
});

document.getElementById('new-album-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('album-error');
    errorEl.style.display = 'none';

    const year = parseInt(document.getElementById('new-album-year').value, 10);
    const title = document.getElementById('new-album-title').value.trim();
    const description = document.getElementById('new-album-description').value.trim();

    if (!year || !title) return;

    try {
        const baseSlug = slugify(`${year}-${title}`);
        await albumsAPI.create({
            year,
            title,
            slug: baseSlug || `album-${Date.now()}`,
            description: description || null,
            sort_order: 0,
            is_active: true
        });
        document.getElementById('new-album-form').reset();
        loadAlbums();
    } catch (e) {
        errorEl.textContent = e.message;
        errorEl.style.display = 'block';
    }
});

async function loadAlbums() {
    const container = document.getElementById('albums-container');
    container.innerHTML = '<p>Loading…</p>';

    try {
        const albums = await albumsAPI.getAll();
        if (albums.length === 0) {
            container.innerHTML = '<p>No albums yet. Create one above.</p>';
            return;
        }

        const years = [...new Set(albums.map(a => a.year))].sort((a, b) => b - a);

        container.innerHTML = years.map(year => {
            const yearAlbums = albums.filter(a => a.year === year);
            return `
                <div class="year-group">
                    <h2>${year}</h2>
                    ${yearAlbums.map(albumRowHtml).join('')}
                </div>`;
        }).join('');

        years.forEach(year => {
            albums.filter(a => a.year === year).forEach(album => {
                document.getElementById(`toggle-${album.id}`).addEventListener('click', () => toggleMediaManager(album.id));
                document.getElementById(`delete-album-${album.id}`).addEventListener('click', () => deleteAlbum(album.id));
                document.getElementById(`file-input-${album.id}`).addEventListener('change', (e) => handleUpload(album.id, e.target.files));
            });
        });
    } catch (e) {
        container.innerHTML = `<p class="error-text">${escapeHtmlAdmin(e.message)}</p>`;
    }
}

function albumRowHtml(album) {
    return `
        <div class="album-row" id="album-row-${album.id}">
            <div class="album-row-top">
                <span class="album-row-title">${escapeHtmlAdmin(album.title)}</span>
                <span class="album-row-actions">
                    <button class="btn btn-outline" id="toggle-${album.id}">Manage media</button>
                    <button class="btn btn-outline" id="delete-album-${album.id}">Delete album</button>
                </span>
            </div>
            <div class="media-manager" id="media-manager-${album.id}">
                <div class="upload-drop">
                    <label class="btn" style="cursor:pointer;">
                        Upload photos / videos
                        <input type="file" id="file-input-${album.id}" accept="image/*,video/*" multiple style="display:none;">
                    </label>
                    <div class="upload-progress" id="upload-progress-${album.id}"></div>
                </div>
                <div class="media-thumbs" id="media-thumbs-${album.id}"></div>
            </div>
        </div>`;
}

async function toggleMediaManager(albumId) {
    const manager = document.getElementById(`media-manager-${albumId}`);
    const isOpen = manager.classList.contains('open');
    document.querySelectorAll('.media-manager.open').forEach(el => el.classList.remove('open'));

    if (!isOpen) {
        manager.classList.add('open');
        await loadMediaForAlbum(albumId);
    }
}

async function loadMediaForAlbum(albumId) {
    const thumbs = document.getElementById(`media-thumbs-${albumId}`);
    thumbs.innerHTML = '<p>Loading…</p>';

    try {
        const media = await mediaAPI.getByAlbum(albumId);
        if (media.length === 0) {
            thumbs.innerHTML = '<p style="color:#999;font-size:13px;">No media yet.</p>';
            return;
        }

        thumbs.innerHTML = media.map(item => {
            const url = mediaUrl(item);
            const el = item.media_type === 'video'
                ? `<video src="${escapeHtmlAdmin(url)}" muted></video>`
                : `<img src="${escapeHtmlAdmin(url)}" alt="">`;
            return `
                <div class="media-thumb">
                    ${el}
                    <button title="Delete" onclick="deleteMedia(${item.id}, ${albumId})">&times;</button>
                </div>`;
        }).join('');
    } catch (e) {
        thumbs.innerHTML = `<p class="error-text">${escapeHtmlAdmin(e.message)}</p>`;
    }
}

async function deleteAlbum(albumId) {
    if (!confirm('Delete this album and all its photos/videos? This cannot be undone.')) return;
    try {
        await albumsAPI.delete(albumId);
        loadAlbums();
    } catch (e) {
        alert(e.message);
    }
}

async function deleteMedia(mediaId, albumId) {
    if (!confirm('Delete this item?')) return;
    try {
        await mediaAPI.delete(mediaId);
        loadMediaForAlbum(albumId);
    } catch (e) {
        alert(e.message);
    }
}

async function handleUpload(albumId, files) {
    const progressEl = document.getElementById(`upload-progress-${albumId}`);
    const fileList = Array.from(files);
    if (fileList.length === 0) return;

    let uploaded = 0;
    let firstImageUrl = null;

    for (const file of fileList) {
        progressEl.textContent = `Uploading ${uploaded + 1} of ${fileList.length}: ${file.name}…`;

        const isVideo = file.type.startsWith('video/');
        const bucket = isVideo ? 'videos' : 'images';

        try {
            const urlResponse = await fetch(`${API_BASE}/gallery-get-upload-url`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    filename: file.name,
                    mimeType: file.type || 'application/octet-stream',
                    albumId,
                    bucket
                })
            });

            const urlData = await urlResponse.json();
            if (!urlData.success) throw new Error(urlData.error || 'Failed to get upload URL');

            const putResponse = await fetch(urlData.signedUrl, {
                method: 'PUT',
                headers: { 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'true' },
                body: file
            });
            if (!putResponse.ok) throw new Error(`Upload failed for ${file.name}`);

            const created = await mediaAPI.create({
                album_id: albumId,
                bucket,
                storage_path: urlData.filePath,
                media_type: isVideo ? 'video' : 'image',
                sort_order: 0
            });

            if (!isVideo && !firstImageUrl) {
                firstImageUrl = urlData.publicUrl;
            }

            uploaded++;
        } catch (e) {
            progressEl.textContent = `Error on ${file.name}: ${e.message}`;
            console.error(e);
        }
    }

    progressEl.textContent = `Uploaded ${uploaded} of ${fileList.length} file(s).`;

    if (firstImageUrl) {
        try {
            const album = await albumsAPI.getById(albumId);
            if (album && !album.cover_url) {
                await albumsAPI.update(albumId, { cover_url: firstImageUrl });
            }
        } catch (e) {
            console.error('Failed to set cover image', e);
        }
    }

    loadMediaForAlbum(albumId);
}

// Init
if (authAPI.isLoggedIn()) {
    showDashboard();
} else {
    showLogin();
}
