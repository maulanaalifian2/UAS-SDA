// main.js — App state, initialization, event wiring

'use strict';

// ===== STATE =====
const state = {
    allTracks: [],      // semua track dari API (referensi, tidak berubah)
    tracks: [],         // urutan aktif: priorityQueue + regularQueue
    currentIndex: 0,
    isPlaying: false,
    isShuffle: false,
    isRepeat: false,
    isLiked: false,
    volume: 0.8,
    currentView: 'dashboard',
    isDraggingProgress: false,
    regularQueue: [],   // array track, FIFO
    priorityQueue: [],  // array track dengan field .priority, sorted DESC
};

// ===== VIEW SWITCHING =====
function switchView(viewName) {
    state.currentView = viewName;

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === viewName);
    });

    document.getElementById('view-dashboard')?.classList.toggle('active', viewName === 'dashboard');
    document.getElementById('view-queue')?.classList.toggle('active', viewName === 'queue');
    document.getElementById('view-home')?.classList.toggle('active', viewName === 'home');
    document.getElementById('view-search')?.classList.toggle('active', viewName === 'search');

    if (viewName === 'library') switchView('home');
}

// ===== LOAD TRACKS FROM API =====
async function loadTracks() {
    try {
        const tracks = await fetchTracks();

        // Simpan semua track sebagai referensi master
        state.allTracks = tracks.map(t => ({ ...t }));

        // Pisah ke queue sesuai queue_type dari API
        state.priorityQueue = tracks
            .filter(t => t.queue_type === 'priority')
            .map(t => ({ ...t, priority: t.priority || 1 }))
            .sort((a, b) => b.priority - a.priority);

        state.regularQueue = tracks
            .filter(t => t.queue_type !== 'priority')
            .map(t => ({ ...t }));

        // Sinkronkan state.tracks
        syncTracksFromQueues();

        if (state.tracks.length > 0) loadTrack(0, false);

        renderUpNextList();
        renderQueueView();
        renderHomeView();
        renderSearchAllTracks();
    } catch (err) {
        console.error('Failed to load tracks:', err);
        showToast('Gagal memuat lagu dari server', 'error');
    }
}

// ===== AUDIO EVENT LISTENERS =====
function initAudioEvents() {
    const audio = document.getElementById('audio-player');

    audio.addEventListener('timeupdate', () => {
        if (!state.isDraggingProgress) updateProgressUI(audio.currentTime, audio.duration);
    });

    audio.addEventListener('loadedmetadata', () => {
        updateProgressUI(0, audio.duration);
        const track = state.tracks[state.currentIndex];
        if (track) track.duration = formatTime(audio.duration);
    });

    audio.addEventListener('ended', () => {
        if (state.isRepeat) {
            audio.currentTime = 0;
            audio.play();
        } else {
            // Coba nextTrack; jika semua queue kosong → tampilkan pesan
            if (state.tracks.length <= 1) {
                showToast('Pesan error: Antrian kosong', 'error');
                showEmptyQueueModal();
            } else {
                nextTrack();
            }
        }
    });

    audio.addEventListener('play',  () => { state.isPlaying = true;  updatePlayPauseUI(); });
    audio.addEventListener('pause', () => { state.isPlaying = false; updatePlayPauseUI(); });
    audio.addEventListener('error', (e) => {
        console.error('Audio error:', e);
        state.isPlaying = false;
        updatePlayPauseUI();
        showToast('Error: tidak dapat memutar lagu', 'error');
    });
}

// ===== BUTTON EVENT WIRING =====
function initButtons() {
    // Play/Pause
    ['dash-play-btn', 'queue-play-btn', 'bar-play-btn'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', togglePlay);
    });

    // Prev / Next
    ['dash-prev-btn', 'queue-prev-btn', 'bar-prev-btn'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', prevTrack);
    });
    ['dash-next-btn', 'queue-next-btn', 'bar-next-btn'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', nextTrack);
    });

    // Shuffle & Repeat
    document.getElementById('dash-shuffle-btn')?.addEventListener('click', toggleShuffle);
    document.getElementById('dash-repeat-btn')?.addEventListener('click', toggleRepeat);

    // Like
    document.getElementById('heart-btn')?.addEventListener('click', toggleLike);
    document.getElementById('heart-btn-bar')?.addEventListener('click', toggleLike);

    // Volume
    document.getElementById('volume-slider')?.addEventListener('input', (e) => setVolume(parseInt(e.target.value)));

    // Queue navigation
    document.getElementById('btn-view-queue')?.addEventListener('click', () => switchView('queue'));
    document.getElementById('bar-queue-btn')?.addEventListener('click', () => {
        switchView(state.currentView === 'queue' ? 'dashboard' : 'queue');
    });

    // ===== SKENARIO 4: Hapus Semua Regular Queue =====
    document.getElementById('btn-clear-regular')?.addEventListener('click', () => {
        if (state.regularQueue.length === 0) {
            showToast('Pesan error: Antrian kosong', 'error');
            showEmptyQueueModal();
            return;
        }
        state.regularQueue = [];
        syncTracksFromQueues();
        renderQueueView();
        renderUpNextList();
        renderHomeView();
        showToast('Regular Queue dikosongkan', 'info');
    });

    // ===== SKENARIO 4: Tombol Dequeue (ambil dari depan) =====
    document.getElementById('btn-dequeue-regular')?.addEventListener('click', () => {
        dequeueRegular();
    });

    // ===== SKENARIO 2: Add to Priority Queue =====
    document.querySelector('.btn-add-priority')?.addEventListener('click', () => {
        openAddToPriorityModal();
    });

    // ===== SKENARIO 1: Add to Regular Queue (di halaman queue) =====
    document.getElementById('btn-add-regular')?.addEventListener('click', () => {
        openAddToRegularModal();
    });

    // Nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            switchView(item.dataset.view || 'dashboard');
        });
    });

    // Hero buttons
    document.getElementById('home-hero-play')?.addEventListener('click', () => {
        if (state.tracks.length) loadTrack(0, true);
        else { showToast('Pesan error: Antrian kosong', 'error'); showEmptyQueueModal(); }
    });

    document.getElementById('home-hero-shuffle')?.addEventListener('click', () => {
        if (state.tracks.length === 0) {
            showToast('Pesan error: Antrian kosong', 'error');
            showEmptyQueueModal();
            return;
        }
        state.isShuffle = true;
        document.getElementById('dash-shuffle-btn')?.classList.add('active');
        loadTrack(Math.floor(Math.random() * state.tracks.length), true);
    });

    // Genre chips
    document.querySelectorAll('.genre-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.genre-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
        });
    });

    // Queue progress click
    const queuePW = document.getElementById('queue-progress-wrapper');
    const audio   = document.getElementById('audio-player');
    queuePW?.addEventListener('click', (e) => {
        const rect = queuePW.getBoundingClientRect();
        const pct  = (e.clientX - rect.left) / rect.width;
        const t    = pct * audio.duration;
        if (!isNaN(t)) audio.currentTime = t;
    });
}

// ===== KEYBOARD SHORTCUTS =====
function initKeyboard() {
    const audio        = document.getElementById('audio-player');
    const volumeSlider = document.getElementById('volume-slider');

    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
        switch (e.code) {
            case 'Space':      e.preventDefault(); togglePlay(); break;
            case 'ArrowRight': e.preventDefault(); audio.currentTime = Math.min(audio.currentTime + 5, audio.duration || 0); break;
            case 'ArrowLeft':  e.preventDefault(); audio.currentTime = Math.max(audio.currentTime - 5, 0); break;
            case 'ArrowUp':
                e.preventDefault();
                if (volumeSlider) { volumeSlider.value = Math.min(parseInt(volumeSlider.value) + 10, 100); setVolume(parseInt(volumeSlider.value)); }
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (volumeSlider) { volumeSlider.value = Math.max(parseInt(volumeSlider.value) - 10, 0); setVolume(parseInt(volumeSlider.value)); }
                break;
            case 'KeyN': nextTrack(); break;
            case 'KeyP': prevTrack(); break;
        }
    });
}

// ===== INIT =====
function init() {
    setVolume(80);
    loadTracks();
    switchView('dashboard');
    initAudioEvents();
    initButtons();
    initKeyboard();
    initSearch();
    initModals();
    initProgressDrag(document.getElementById('dash-progress-wrapper'));
    initProgressDrag(document.getElementById('bar-progress-wrapper'));
}

document.addEventListener('DOMContentLoaded', init);