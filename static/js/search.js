// search.js — Search view functionality

'use strict';

function highlightText(text, query) {
    if (!query) return text;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
}

function renderSearchAllTracks() {
    const searchAllTracks = document.getElementById('search-all-tracks');
    if (!searchAllTracks) return;
    searchAllTracks.innerHTML = '';
    state.tracks.forEach((track, i) => {
        const isActive = i === state.currentIndex;
        const item = document.createElement('div');
        item.className = `search-all-item${isActive ? ' active' : ''}`;
        item.innerHTML = `
            <img class="search-all-cover" src="${track.cover}" alt="${track.title}" onerror="this.src='https://images.unsplash.com/photo-1518770660439-4636190af475?w=80&h=80&fit=crop'">
            <div class="search-all-info">
                <div class="search-all-title">${track.title}</div>
                <div class="search-all-artist">${track.artist}</div>
            </div>
            <span class="search-all-badge ${track.queue_type}">${track.queue_type === 'priority' ? 'Priority' : 'Regular'}</span>
            <span class="search-all-dur">${track.duration !== '0:00' ? track.duration : '—'}</span>
        `;
        item.addEventListener('click', () => loadTrack(i, true));
        searchAllTracks.appendChild(item);
    });
}

function doSearch(query) {
    const searchClearBtn = document.getElementById('search-clear-btn');
    const searchResultsSection = document.getElementById('search-results-section');
    const searchBrowseSection = document.getElementById('search-browse-section');
    const searchResultsList = document.getElementById('search-results-list');
    const searchQueryLabel = document.getElementById('search-query-label');
    const searchResultsCount = document.getElementById('search-results-count');
    const searchEmpty = document.getElementById('search-empty');

    const q = query.trim().toLowerCase();
    if (searchClearBtn) searchClearBtn.style.display = q ? 'flex' : 'none';

    if (!q) {
        if (searchResultsSection) searchResultsSection.style.display = 'none';
        if (searchBrowseSection) searchBrowseSection.style.display = 'block';
        return;
    }

    if (searchResultsSection) searchResultsSection.style.display = 'block';
    if (searchBrowseSection) searchBrowseSection.style.display = 'none';
    if (searchQueryLabel) searchQueryLabel.textContent = query;

    const results = state.tracks.filter(t =>
        t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );

    if (searchResultsCount) searchResultsCount.textContent = `${results.length} ditemukan`;
    if (searchResultsList) searchResultsList.innerHTML = '';

    if (results.length === 0) {
        if (searchEmpty) searchEmpty.style.display = 'flex';
        return;
    }

    if (searchEmpty) searchEmpty.style.display = 'none';

    results.forEach((track, idx) => {
        const originalIndex = state.tracks.indexOf(track);
        const isActive = originalIndex === state.currentIndex;
        const item = document.createElement('div');
        item.className = `search-result-item${isActive ? ' active' : ''}`;
        item.innerHTML = `
            <span class="search-result-num">${idx + 1}</span>
            <img class="search-result-cover" src="${track.cover}" alt="${track.title}" onerror="this.src='https://images.unsplash.com/photo-1518770660439-4636190af475?w=80&h=80&fit=crop'">
            <div class="search-result-info">
                <div class="search-result-title">${highlightText(track.title, query)}</div>
                <div class="search-result-artist">${highlightText(track.artist, query)}</div>
            </div>
            <span class="search-result-duration">${track.duration !== '0:00' ? track.duration : '—'}</span>
            <button class="search-result-play" title="Play">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </button>
        `;
        item.querySelector('.search-result-play')?.addEventListener('click', (e) => { e.stopPropagation(); loadTrack(originalIndex, true); });
        item.addEventListener('click', () => loadTrack(originalIndex, true));
        if (searchResultsList) searchResultsList.appendChild(item);
    });
}

function initSearch() {
    const searchBigInput = document.getElementById('search-big-input');
    const searchClearBtn = document.getElementById('search-clear-btn');

    searchBigInput?.addEventListener('input', (e) => doSearch(e.target.value));

    searchClearBtn?.addEventListener('click', () => {
        if (searchBigInput) searchBigInput.value = '';
        doSearch('');
        searchBigInput?.focus();
    });

    document.getElementById('search-input')?.addEventListener('focus', () => {
        switchView('search');
        searchBigInput?.focus();
    });

    document.querySelectorAll('.browse-card').forEach(card => {
        card.addEventListener('click', () => {
            const genre = card.dataset.genre;
            document.querySelectorAll('.browse-card').forEach(c => c.style.outline = 'none');
            card.style.outline = `2px solid var(--accent-purple)`;
            if (genre === 'all') { loadTrack(0, true); }
            else { loadTrack(Math.floor(Math.random() * state.tracks.length), true); }
            setTimeout(() => { card.style.outline = 'none'; }, 600);
        });
    });
}
