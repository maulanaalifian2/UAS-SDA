// queue.js — Queue management logic
// Skenario 1: Tambah ke Regular Queue
// Skenario 2: Tambah ke Priority Queue dengan urutan berdasarkan priority (p)
// Skenario 3: Hapus lagu dari antrian
// Skenario 4: Dequeue pada queue kosong → pesan error

'use strict';

// ===== STRUKTUR DATA =====
// state.regularQueue  → array of { ...track }          (FIFO)
// state.priorityQueue → array of { ...track, priority } (sorted by priority DESC)

// ===== SKENARIO 1: Tambah ke Regular Queue =====
function enqueueRegular(track) {
    // Cek duplikat (opsional, boleh dihapus jika ingin boleh duplikat)
    const alreadyInQueue = state.regularQueue.some(t => t.id === track.id);
    if (alreadyInQueue) {
        showToast(`"${track.title}" sudah ada di Regular Queue`, 'warning');
        return false;
    }

    const trackCopy = { ...track, queue_type: 'regular' };
    state.regularQueue.push(trackCopy); // FIFO: masuk di belakang

    // Sinkronkan ke state.tracks agar render benar
    syncTracksFromQueues();
    renderQueueView();
    renderUpNextList();
    renderHomeView();

    showToast(`"${track.title}" ditambahkan ke Regular Queue`, 'success');
    return true;
}

// ===== SKENARIO 2: Tambah ke Priority Queue =====
// parameter priority: angka, makin BESAR makin TINGGI prioritas
function enqueuePriority(track, priority = 1) {
    const p = parseInt(priority) || 1;

    const alreadyInQueue = state.priorityQueue.some(t => t.id === track.id);
    if (alreadyInQueue) {
        showToast(`"${track.title}" sudah ada di Priority Queue`, 'warning');
        return false;
    }

    const trackCopy = { ...track, queue_type: 'priority', priority: p };
    state.priorityQueue.push(trackCopy);

    // Sort descending: p=3 → index 0 (putar duluan), p=1 → index terakhir
    state.priorityQueue.sort((a, b) => b.priority - a.priority);

    syncTracksFromQueues();
    renderQueueView();
    renderUpNextList();
    renderHomeView();

    showToast(`"${track.title}" ditambahkan ke Priority Queue (p=${p})`, 'success');
    return true;
}

// ===== SKENARIO 3: Hapus lagu dari antrian =====
function dequeueTrackById(trackId) {
    const inPriority = state.priorityQueue.findIndex(t => t.id === trackId);
    const inRegular  = state.regularQueue.findIndex(t => t.id === trackId);

    if (inPriority === -1 && inRegular === -1) {
        showToast('Lagu tidak ditemukan di antrian', 'error');
        return false;
    }

    let removedTitle = '';

    if (inPriority !== -1) {
        removedTitle = state.priorityQueue[inPriority].title;
        state.priorityQueue.splice(inPriority, 1);
    } else {
        removedTitle = state.regularQueue[inRegular].title;
        state.regularQueue.splice(inRegular, 1);
    }

    syncTracksFromQueues();

    // Jaga currentIndex agar tidak out of bounds
    if (state.currentIndex >= state.tracks.length && state.tracks.length > 0) {
        state.currentIndex = state.tracks.length - 1;
    }

    renderQueueView();
    renderUpNextList();
    renderHomeView();

    showToast(`"${removedTitle}" dihapus dari antrian`, 'info');
    return true;
}

// ===== SKENARIO 4: Dequeue dari Regular Queue (FIFO) =====
// Mengeluarkan lagu paling depan dari Regular Queue
function dequeueRegular() {
    if (state.regularQueue.length === 0) {
        // Pesan error: Antrian kosong
        showToast('Pesan error: Antrian kosong', 'error');
        showEmptyQueueModal();
        return null;
    }

    const track = state.regularQueue.shift(); // Ambil dari depan (FIFO)
    syncTracksFromQueues();
    renderQueueView();
    renderUpNextList();
    renderHomeView();
    showToast(`Dequeue: "${track.title}" dikeluarkan dari antrian`, 'info');
    return track;
}

// ===== HELPER: Urutan putar =====
// Priority Queue diputar duluan (sorted by priority DESC), lalu Regular Queue (FIFO)
function getPlayOrder() {
    const order = [...state.priorityQueue, ...state.regularQueue];
    return order.map((t, i) => `${i + 1}. ${t.title} ${t.priority ? `(p=${t.priority})` : ''}`);
}

// ===== HELPER: Sinkronisasi state.tracks =====
// state.tracks = [lagu sedang diputar (jika ada)] + priorityQueue + regularQueue
function syncTracksFromQueues() {
    const currentTrack = state.tracks[state.currentIndex] || null;

    // Gabung: priority dulu, lalu regular
    const allQueued = [...state.priorityQueue, ...state.regularQueue];

    if (currentTrack) {
        // Pastikan lagu aktif tetap ada di tracks
        const stillExists = allQueued.some(t => t.id === currentTrack.id);
        if (!stillExists) {
            // Lagu aktif sudah dihapus dari queue, set ke track pertama yang ada
            state.tracks = allQueued;
            state.currentIndex = 0;
        } else {
            state.tracks = allQueued;
            state.currentIndex = state.tracks.findIndex(t => t.id === currentTrack.id);
        }
    } else {
        state.tracks = allQueued;
        state.currentIndex = 0;
    }
}

// ===== UI: Modal Queue Kosong =====
function showEmptyQueueModal() {
    const modal = document.getElementById('empty-queue-modal');
    if (modal) {
        modal.classList.add('show');
        setTimeout(() => modal.classList.remove('show'), 3000);
    }
}

// ===== UI: Toast Notification =====
// type: 'success' | 'error' | 'warning' | 'info'
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
        success: '✓',
        error:   '✕',
        warning: '⚠',
        info:    'ℹ',
    };

    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || 'ℹ'}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
    `;

    container.appendChild(toast);

    // Auto remove setelah 3.5 detik
    setTimeout(() => {
        toast.classList.add('toast-fade-out');
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}