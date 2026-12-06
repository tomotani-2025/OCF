/**
 * Public gallery rendering: years list, album list per year, media grid + lightbox.
 * Requires supabase-client.js to be loaded first.
 */

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
}

async function renderYears() {
    const grid = document.getElementById('years-grid');
    const empty = document.getElementById('empty-state');
    try {
        const albums = await albumsAPI.getAll();
        const years = [...new Set(albums.map(a => a.year))].sort((a, b) => b - a);

        if (years.length === 0) {
            grid.style.display = 'none';
            empty.style.display = 'block';
            return;
        }

        grid.innerHTML = years.map(year => {
            const yearAlbums = albums.filter(a => a.year === year);
            const cover = yearAlbums.find(a => a.cover_url)?.cover_url;
            const thumb = cover
                ? `<img class="thumb" src="${escapeHtml(cover)}" alt="${year}" loading="lazy">`
                : `<div class="thumb-placeholder">${year}</div>`;
            return `
                <a class="card" href="year.html?year=${year}">
                    ${thumb}
                    <div class="card-body">
                        <p class="card-title">${year}</p>
                        <p class="card-meta">${yearAlbums.length} album${yearAlbums.length === 1 ? '' : 's'}</p>
                    </div>
                </a>`;
        }).join('');
    } catch (e) {
        console.error(e);
        grid.innerHTML = '<p>Could not load albums.</p>';
    }
}

async function renderAlbumsForYear() {
    const params = new URLSearchParams(location.search);
    const year = params.get('year');
    document.getElementById('year-title').textContent = year || '';

    const grid = document.getElementById('albums-grid');
    const empty = document.getElementById('empty-state');

    try {
        const albums = await albumsAPI.getByYear(year);

        if (albums.length === 0) {
            grid.style.display = 'none';
            empty.style.display = 'block';
            return;
        }

        grid.innerHTML = albums.map(album => {
            const thumb = album.cover_url
                ? `<img class="thumb" src="${escapeHtml(album.cover_url)}" alt="${escapeHtml(album.title)}" loading="lazy">`
                : `<div class="thumb-placeholder">${escapeHtml(album.title.charAt(0))}</div>`;
            return `
                <a class="card" href="album.html?slug=${encodeURIComponent(album.slug)}">
                    ${thumb}
                    <div class="card-body">
                        <p class="card-title">${escapeHtml(album.title)}</p>
                        ${album.description ? `<p class="card-meta">${escapeHtml(album.description)}</p>` : ''}
                    </div>
                </a>`;
        }).join('');
    } catch (e) {
        console.error(e);
        grid.innerHTML = '<p>Could not load albums.</p>';
    }
}

let currentMedia = [];
let currentIndex = 0;

function openLightbox(index) {
    currentIndex = index;
    const item = currentMedia[index];
    const box = document.getElementById('lightbox');
    const content = document.getElementById('lightbox-content');

    content.innerHTML = item.media_type === 'video'
        ? `<video src="${escapeHtml(mediaUrl(item))}" controls autoplay></video>`
        : `<img src="${escapeHtml(mediaUrl(item))}" alt="${escapeHtml(item.caption || '')}">`;

    box.classList.add('open');
}

function closeLightbox() {
    document.getElementById('lightbox').classList.remove('open');
    document.getElementById('lightbox-content').innerHTML = '';
}

function navLightbox(delta) {
    const next = (currentIndex + delta + currentMedia.length) % currentMedia.length;
    openLightbox(next);
}

async function renderAlbum() {
    const params = new URLSearchParams(location.search);
    const slug = params.get('slug');
    const grid = document.getElementById('media-grid');
    const empty = document.getElementById('empty-state');

    try {
        const album = await albumsAPI.getBySlug(slug);
        if (!album) {
            document.getElementById('album-title').textContent = 'Album not found';
            grid.style.display = 'none';
            empty.style.display = 'block';
            return;
        }

        document.getElementById('album-title').textContent = album.title;
        document.getElementById('album-year-link').textContent = album.year;
        document.getElementById('album-year-link').href = `year.html?year=${album.year}`;
        if (album.description) {
            document.getElementById('album-description').textContent = album.description;
        }

        currentMedia = await mediaAPI.getByAlbum(album.id);

        if (currentMedia.length === 0) {
            grid.style.display = 'none';
            empty.style.display = 'block';
            return;
        }

        grid.innerHTML = currentMedia.map((item, i) => {
            const inner = item.media_type === 'video'
                ? `<video src="${escapeHtml(mediaUrl(item))}" muted></video><span class="video-badge">▶ Video</span>`
                : `<img src="${escapeHtml(mediaUrl(item))}" alt="${escapeHtml(item.caption || '')}" loading="lazy">`;
            return `<div class="media-item" onclick="openLightbox(${i})">${inner}</div>`;
        }).join('');

        document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
        document.getElementById('lightbox-prev').addEventListener('click', () => navLightbox(-1));
        document.getElementById('lightbox-next').addEventListener('click', () => navLightbox(1));
        document.getElementById('lightbox').addEventListener('click', (e) => {
            if (e.target.id === 'lightbox') closeLightbox();
        });
        document.addEventListener('keydown', (e) => {
            if (!document.getElementById('lightbox').classList.contains('open')) return;
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') navLightbox(-1);
            if (e.key === 'ArrowRight') navLightbox(1);
        });
    } catch (e) {
        console.error(e);
        grid.innerHTML = '<p>Could not load album.</p>';
    }
}
