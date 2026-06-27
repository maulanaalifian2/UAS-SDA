// playlist.js — Track list, queue, and home view rendering

'use strict';

function renderUpNextList() {
    const upNextList = document.getElementById('up-next-list');
    const upNextCount = document.getElementById('up-next-count');
    if (!upNextList) return;
    upNextList.innerHTML = '';
    const otherTracks = state.tracks.filter((_, i) => i !== state.currentIndex);
    if (upNextCount) upNextCount.textContent = `${otherTracks.length} tracks`;
    otherTracks.forEach((track) => {
        const originalIndex = state.tracks.indexOf(track);
        const item = document.createElement('div');
        item.className = 'track-item';
        item.innerHTML = `
            <div class="track-item-drag"><span></span><span></span><span></span></div>
            <img class="track-item-cover" src="${track.cover}" alt="${track.title}" onerror="this.src='https://images.unsplash.com/photo-1518770660439-4636190af475?w=80&h=80&fit=crop'">
            <div class="track-item-info">
                <div class="track-item-title">${track.title}</div>
                <div class="track-item-artist">${track.artist}</div>
            </div>
            <span class="track-item-duration">${track.duration !== '0:00' ? track.duration : '—'}</span>
        `;
        item.addEventListener('click', () => loadTrack(originalIndex, true));
        upNextList.appendChild(item);
    });
}

function renderQueueView() {
    renderPriorityQueue();
    renderRegularQueue();
}

function renderPriorityQueue() {
    const list = document.getElementById('priority-queue-list');
    if (!list) return;
    list.innerHTML = '';

    if (state.priorityQueue.length === 0) {
        list.innerHTML = `<div style="color:var(--text-muted);font-size:12px;padding:12px 8px;">No priority tracks</div>`;
        return;
    }

    state.priorityQueue.forEach((track, idx) => {
        const isActive = state.tracks.findIndex(t => t.id === track.id) === state.currentIndex;
        const item = document.createElement('div');
        item.className = `queue-track-item${isActive ? ' priority-active' : ''}`;
        item.innerHTML = `
            <img class="queue-track-cover" src="${track.cover}" alt="${track.title}"
                 onerror="this.src='https://images.unsplash.com/photo-1518770660439-4636190af475?w=80&h=80&fit=crop'">
            <div class="queue-track-info">
                <div class="queue-track-title">${track.title}</div>
                <div class="queue-track-artist">${track.artist}</div>
            </div>
            <span class="queue-track-badge">p=${track.priority || 1}</span>
            <button class="queue-track-remove" data-id="${track.id}" title="Hapus dari antrian">✕</button>
        `;
        item.querySelector('.queue-track-remove').addEventListener('click', (e) => {
            e.stopPropagation();
            dequeueTrackById(track.id);
        });
        item.addEventListener('click', () => {
            const idx2 = state.tracks.findIndex(t => t.id === track.id);
            if (idx2 !== -1) loadTrack(idx2, true);
        });
        list.appendChild(item);
    });
}

function renderRegularQueue() {
    const list = document.getElementById('regular-queue-list');
    if (!list) return;
    list.innerHTML = '';

    if (state.regularQueue.length === 0) {
        list.innerHTML = `<div style="color:var(--text-muted);font-size:12px;padding:12px 8px;">Queue kosong</div>`;
        return;
    }

    state.regularQueue.forEach((track, idx) => {
        const isActive = state.tracks.findIndex(t => t.id === track.id) === state.currentIndex;
        const item = document.createElement('div');
        item.className = `queue-track-item${isActive ? ' active' : ''}`;
        item.innerHTML = `
            <span class="queue-track-pos">${idx + 1}</span>
            <img class="queue-track-cover" src="${track.cover}" alt="${track.title}"
                 onerror="this.src='https://images.unsplash.com/photo-1518770660439-4636190af475?w=80&h=80&fit=crop'">
            <div class="queue-track-info">
                <div class="queue-track-title">${track.title}</div>
                <div class="queue-track-artist">${track.artist}</div>
            </div>
            <span class="queue-track-duration">${track.duration !== '0:00' ? track.duration : '—'}</span>
            <button class="queue-track-remove" data-id="${track.id}" title="Hapus dari antrian">✕</button>
        `;
        item.querySelector('.queue-track-remove').addEventListener('click', (e) => {
            e.stopPropagation();
            dequeueTrackById(track.id);
        });
        item.addEventListener('click', () => {
            const idx2 = state.tracks.findIndex(t => t.id === track.id);
            if (idx2 !== -1) loadTrack(idx2, true);
        });
        list.appendChild(item);
    });
}

function clearRegularQueue() {
    state.tracks = state.tracks.filter(t => t.queue_type === 'priority' || state.tracks.indexOf(t) === state.currentIndex);
    const currentStillExists = state.tracks[state.currentIndex];
    if (!currentStillExists && state.tracks.length > 0) state.currentIndex = 0;
    renderQueueView();
    renderUpNextList();
}

function renderHomeView() {
    renderRecentGrid();
    renderTracksTable();
    const statTracks = document.getElementById('stat-tracks');
    const trackCount = document.getElementById('home-track-count');
    if (statTracks) statTracks.textContent = state.tracks.length;
    if (trackCount) trackCount.textContent = `${state.tracks.length} tracks`;
}

function renderRecentGrid() {
    const grid = document.getElementById('home-recent-grid');
    if (!grid) return;
    grid.innerHTML = '';
    state.tracks.forEach((track, i) => {
        const card = document.createElement('div');
        card.className = 'track-card';
        card.innerHTML = `
            <div class="track-card-cover-wrap">
                <img class="track-card-cover" src="${track.cover}" alt="${track.title}" onerror="this.src='https://images.unsplash.com/photo-1518770660439-4636190af475?w=300&h=300&fit=crop'">
                ${track.queue_type === 'priority' ? '<span class="track-card-badge priority">Priority</span>' : '<span class="track-card-badge">Regular</span>'}
                <div class="track-card-overlay">
                    <div class="track-card-play-icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                    </div>
                </div>
            </div>
            <div class="track-card-body">
                <div class="track-card-title">${track.title}</div>
                <div class="track-card-artist">${track.artist}</div>
            </div>
        `;
        card.addEventListener('click', () => loadTrack(i, true));
        grid.appendChild(card);
    });
}

function renderTracksTable() {
    const tbody = document.getElementById('home-tracks-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    state.tracks.forEach((track, i) => {
        const isActive = i === state.currentIndex;
        const row = document.createElement('div');
        row.className = `table-track-row${isActive ? ' active' : ''}`;
        row.innerHTML = `
            <span class="tr-num">${i + 1}</span>
            <div class="tr-num-hover">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </div>
            <div class="tr-title-wrap">
                <img class="tr-cover" src="${track.cover}" alt="${track.title}" onerror="this.src='https://images.unsplash.com/photo-1518770660439-4636190af475?w=80&h=80&fit=crop'">
                <div class="tr-text">
                    <div class="tr-title">${track.title}</div>
                    <div class="tr-artist-inline">${track.artist}</div>
                </div>
            </div>
            <span class="tr-artist">${track.artist}</span>
            <span class="tr-type"><span class="type-badge ${track.queue_type}">${track.queue_type === 'priority' ? 'Priority' : 'Regular'}</span></span>
            <span class="tr-duration">${track.duration !== '0:00' ? track.duration : '—'}</span>
        `;
        row.addEventListener('click', () => loadTrack(i, true));
        tbody.appendChild(row);
    });
}
