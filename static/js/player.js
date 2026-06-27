// player.js — Audio engine and playback controls

'use strict';

const audio = document.getElementById('audio-player');

function loadTrack(index, autoPlay = false) {
    if (index < 0 || index >= state.tracks.length) return;

    state.currentIndex = index;
    const track = state.tracks[index];

    audio.src = getTrackUrl(track);
    audio.volume = state.volume;

    updateTrackUI(track);

    if (autoPlay) {
        audio.play().then(() => {
            state.isPlaying = true;
            updatePlayPauseUI();
        }).catch(err => console.warn('Autoplay blocked:', err));
    } else {
        state.isPlaying = false;
        updatePlayPauseUI();
    }

    updateProgressUI(0, 0);
    renderUpNextList();
    renderQueueView();
    renderHomeView();
}

function updateTrackUI(track) {
    const mainCover = document.getElementById('main-cover');
    const mainTitle = document.getElementById('main-title');
    const mainArtist = document.getElementById('main-artist');
    const queueCover = document.getElementById('queue-cover');
    const queueTitle = document.getElementById('queue-title');
    const queueArtist = document.getElementById('queue-artist');
    const barCover = document.getElementById('bar-cover');
    const barTitle = document.getElementById('bar-title');
    const barArtist = document.getElementById('bar-artist');

    if (mainCover) mainCover.src = track.cover;
    if (mainTitle) mainTitle.textContent = track.title;
    if (mainArtist) mainArtist.textContent = track.artist;
    if (queueCover) queueCover.src = track.cover;
    if (queueTitle) queueTitle.textContent = track.title;
    if (queueArtist) queueArtist.textContent = track.artist;
    if (barCover) barCover.src = track.cover;
    if (barTitle) barTitle.textContent = track.title;
    if (barArtist) barArtist.textContent = track.artist;

    const glowEl = document.querySelector('.cover-glow');
    const glowColors = [
        'rgba(197, 163, 255, 0.3)',
        'rgba(0, 243, 255, 0.25)',
        'rgba(255, 100, 180, 0.25)',
        'rgba(100, 220, 255, 0.25)',
    ];
    if (glowEl) {
        glowEl.style.background = `radial-gradient(ellipse at center, ${glowColors[state.currentIndex % glowColors.length]} 0%, transparent 70%)`;
    }
}

function togglePlay() {
    if (!audio.src) return;
    if (state.isPlaying) {
        audio.pause();
        state.isPlaying = false;
    } else {
        audio.play().then(() => { state.isPlaying = true; }).catch(err => console.warn('Play error:', err));
    }
    updatePlayPauseUI();
}

function updatePlayPauseUI() {
    const sidebarWaveform = document.querySelector('.sidebar-waveform');
    const allPlayBtns = [
        document.getElementById('dash-play-btn'),
        document.getElementById('queue-play-btn'),
        document.getElementById('bar-play-btn'),
    ];
    allPlayBtns.forEach(btn => {
        if (!btn) return;
        const iconPlay = btn.querySelector('.icon-play');
        const iconPause = btn.querySelector('.icon-pause');
        if (iconPlay) iconPlay.style.display = state.isPlaying ? 'none' : 'block';
        if (iconPause) iconPause.style.display = state.isPlaying ? 'block' : 'none';
    });
    if (sidebarWaveform) {
        sidebarWaveform.classList.toggle('playing', state.isPlaying);
    }
}

function prevTrack() {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    let newIndex = state.currentIndex - 1;
    if (newIndex < 0) newIndex = state.tracks.length - 1;
    loadTrack(newIndex, state.isPlaying);
}

function nextTrack() {
    let newIndex;
    if (state.isShuffle) {
        do { newIndex = Math.floor(Math.random() * state.tracks.length); }
        while (newIndex === state.currentIndex && state.tracks.length > 1);
    } else {
        newIndex = (state.currentIndex + 1) % state.tracks.length;
    }
    loadTrack(newIndex, state.isPlaying);
}

function updateProgressUI(current, duration) {
    const pct = duration > 0 ? (current / duration) * 100 : 0;
    const pctStr = `${pct}%`;

    const elems = {
        dashFill: document.getElementById('dash-progress-fill'),
        dashThumb: document.getElementById('dash-progress-thumb'),
        dashCur: document.getElementById('dash-time-current'),
        dashTot: document.getElementById('dash-time-total'),
        queueFill: document.getElementById('queue-progress-fill'),
        queueCur: document.getElementById('queue-time-current'),
        queueTot: document.getElementById('queue-time-total'),
        barFill: document.getElementById('bar-progress-fill'),
        barThumb: document.getElementById('bar-progress-thumb'),
        barCur: document.getElementById('bar-time-current'),
        barTot: document.getElementById('bar-time-total'),
    };

    if (elems.dashFill) elems.dashFill.style.width = pctStr;
    if (elems.dashThumb) elems.dashThumb.style.left = pctStr;
    if (elems.dashCur) elems.dashCur.textContent = formatTime(current);
    if (elems.dashTot) elems.dashTot.textContent = formatTime(duration);
    if (elems.queueFill) elems.queueFill.style.width = pctStr;
    if (elems.queueCur) elems.queueCur.textContent = formatTime(current);
    if (elems.queueTot) elems.queueTot.textContent = formatTime(duration);
    if (elems.barFill) elems.barFill.style.width = pctStr;
    if (elems.barThumb) elems.barThumb.style.left = pctStr;
    if (elems.barCur) elems.barCur.textContent = formatTime(current);
    if (elems.barTot) elems.barTot.textContent = formatTime(duration);
}

function seekTo(e, wrapperEl) {
    const rect = wrapperEl.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const pct = x / rect.width;
    const newTime = pct * audio.duration;
    if (!isNaN(newTime)) audio.currentTime = newTime;
}

function initProgressDrag(wrapper) {
    if (!wrapper) return;
    let dragging = false;
    wrapper.addEventListener('mousedown', (e) => { dragging = true; state.isDraggingProgress = true; seekTo(e, wrapper); });
    document.addEventListener('mousemove', (e) => { if (dragging) seekTo(e, wrapper); });
    document.addEventListener('mouseup', () => { if (dragging) { dragging = false; state.isDraggingProgress = false; } });
    wrapper.addEventListener('touchstart', (e) => { dragging = true; state.isDraggingProgress = true; seekTo(e.touches[0], wrapper); }, { passive: true });
    document.addEventListener('touchmove', (e) => { if (dragging) seekTo(e.touches[0], wrapper); }, { passive: true });
    document.addEventListener('touchend', () => { dragging = false; state.isDraggingProgress = false; });
}

function setVolume(val) {
    state.volume = val / 100;
    audio.volume = state.volume;
    const volumeSlider = document.getElementById('volume-slider');
    if (volumeSlider) {
        volumeSlider.style.background = `linear-gradient(to right, var(--accent-cyan) 0%, var(--accent-cyan) ${val}%, var(--bg-elevated) ${val}%, var(--bg-elevated) 100%)`;
    }
}

function toggleShuffle() {
    state.isShuffle = !state.isShuffle;
    document.getElementById('dash-shuffle-btn')?.classList.toggle('active', state.isShuffle);
}

function toggleRepeat() {
    state.isRepeat = !state.isRepeat;
    document.getElementById('dash-repeat-btn')?.classList.toggle('active', state.isRepeat);
}

function toggleLike() {
    state.isLiked = !state.isLiked;
    const heartBtn = document.getElementById('heart-btn');
    const heartBtnBar = document.getElementById('heart-btn-bar');
    heartBtn?.classList.toggle('liked', state.isLiked);
    heartBtnBar?.classList.toggle('liked', state.isLiked);
    if (heartBtn) { const p = heartBtn.querySelector('path'); if (p) p.style.fill = state.isLiked ? 'var(--accent-purple)' : 'none'; }
    if (heartBtnBar) { const p = heartBtnBar.querySelector('path'); if (p) p.style.fill = state.isLiked ? 'var(--accent-purple)' : 'none'; }
}
