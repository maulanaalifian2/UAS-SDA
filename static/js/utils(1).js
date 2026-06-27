// utils.js — Shared utility functions

'use strict';

function formatTime(secs) {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function getTrackUrl(track) {
    return `/static/${encodeURIComponent(track.file)}`;
}
