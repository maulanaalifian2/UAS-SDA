// modal.js — Modal and overlay management

'use strict';

// Reserved for future modal functionality
// (add to priority queue dialog, track detail overlay, etc.)
// modal.js — Modal Add to Queue logic

'use strict';

// ===== BUKA MODAL PRIORITY =====
function openAddToPriorityModal() {
    const modal = document.getElementById('modal-add-priority');
    const select = document.getElementById('modal-track-select');
    if (!modal || !select) return;

    // Populate dropdown dengan semua track dari API
    select.innerHTML = '<option value="">-- Pilih lagu --</option>';
    state.tracks.forEach(track => {
        const opt = document.createElement('option');
        opt.value = track.id;
        opt.textContent = `${track.title} — ${track.artist}`;
        select.appendChild(opt);
    });

    // Update preview urutan
    updatePriorityOrderPreview();

    modal.style.display = 'flex';
}

function closePriorityModal() {
    const modal = document.getElementById('modal-add-priority');
    if (modal) modal.style.display = 'none';
}

function updatePriorityOrderPreview() {
    const container = document.getElementById('modal-play-order');
    if (!container) return;

    const pInput = document.getElementById('modal-priority-input');
    const selectEl = document.getElementById('modal-track-select');
    const newP = parseInt(pInput?.value) || 1;
    const selectedId = parseInt(selectEl?.value);

    // Buat simulasi antrian setelah penambahan
    let simQueue = [...state.priorityQueue];
    if (selectedId) {
        const track = state.tracks.find(t => t.id === selectedId);
        if (track && !simQueue.some(t => t.id === selectedId)) {
            simQueue.push({ ...track, priority: newP });
        }
    }
    simQueue.sort((a, b) => b.priority - a.priority);
    const simRegular = [...state.regularQueue];
    const fullOrder = [...simQueue, ...simRegular];

    if (fullOrder.length === 0) {
        container.innerHTML = '<span style="color:var(--text-muted);font-size:12px;">Belum ada lagu di queue</span>';
        return;
    }

    container.innerHTML = fullOrder.map((t, i) =>
        `<div class="order-item ${t.queue_type === 'priority' ? 'order-priority' : ''}">
            <span class="order-num">${i + 1}</span>
            <span class="order-title">${t.title}</span>
            ${t.priority ? `<span class="order-badge">p=${t.priority}</span>` : ''}
        </div>`
    ).join('');
}

// ===== BUKA MODAL REGULAR =====
function openAddToRegularModal() {
    const modal = document.getElementById('modal-add-regular');
    const select = document.getElementById('modal-regular-track-select');
    if (!modal || !select) return;

    select.innerHTML = '<option value="">-- Pilih lagu --</option>';
    state.tracks.forEach(track => {
        const opt = document.createElement('option');
        opt.value = track.id;
        opt.textContent = `${track.title} — ${track.artist}`;
        select.appendChild(opt);
    });

    updateRegularOrderPreview();
    modal.style.display = 'flex';
}

function closeRegularModal() {
    const modal = document.getElementById('modal-add-regular');
    if (modal) modal.style.display = 'none';
}

function updateRegularOrderPreview() {
    const container = document.getElementById('modal-regular-order');
    if (!container) return;

    if (state.regularQueue.length === 0) {
        container.innerHTML = '<span style="color:var(--text-muted);font-size:12px;">Queue kosong</span>';
        return;
    }

    container.innerHTML = state.regularQueue.map((t, i) =>
        `<div class="order-item">
            <span class="order-num">${i + 1}</span>
            <span class="order-title">${t.title}</span>
        </div>`
    ).join('');
}

// ===== INIT EVENT MODAL =====
function initModals() {
    // --- Priority Modal ---
    document.getElementById('modal-priority-close')?.addEventListener('click', closePriorityModal);
    document.getElementById('modal-priority-cancel')?.addEventListener('click', closePriorityModal);

    // Live preview saat ubah priority value
    document.getElementById('modal-priority-input')?.addEventListener('input', updatePriorityOrderPreview);
    document.getElementById('modal-track-select')?.addEventListener('change', updatePriorityOrderPreview);

    document.getElementById('modal-priority-confirm')?.addEventListener('click', () => {
        const selectEl = document.getElementById('modal-track-select');
        const pInput   = document.getElementById('modal-priority-input');
        const trackId  = parseInt(selectEl?.value);
        const priority = parseInt(pInput?.value) || 1;

        if (!trackId) { showToast('Pilih lagu terlebih dahulu', 'warning'); return; }

        // Cari track dari semua tracks yang pernah di-load (gunakan allTracks)
        const track = state.allTracks.find(t => t.id === trackId)
                   || state.tracks.find(t => t.id === trackId);
        if (!track) { showToast('Lagu tidak ditemukan', 'error'); return; }

        const ok = enqueuePriority(track, priority);
        if (ok) closePriorityModal();
    });

    // Close overlay click
    document.getElementById('modal-add-priority')?.addEventListener('click', (e) => {
        if (e.target.id === 'modal-add-priority') closePriorityModal();
    });

    // --- Regular Modal ---
    document.getElementById('modal-regular-close')?.addEventListener('click', closeRegularModal);
    document.getElementById('modal-regular-cancel')?.addEventListener('click', closeRegularModal);

    document.getElementById('modal-regular-confirm')?.addEventListener('click', () => {
        const selectEl = document.getElementById('modal-regular-track-select');
        const trackId  = parseInt(selectEl?.value);

        if (!trackId) { showToast('Pilih lagu terlebih dahulu', 'warning'); return; }

        const track = state.allTracks.find(t => t.id === trackId)
                   || state.tracks.find(t => t.id === trackId);
        if (!track) { showToast('Lagu tidak ditemukan', 'error'); return; }

        const ok = enqueueRegular(track);
        if (ok) closeRegularModal();
    });

    document.getElementById('modal-add-regular')?.addEventListener('click', (e) => {
        if (e.target.id === 'modal-add-regular') closeRegularModal();
    });
}