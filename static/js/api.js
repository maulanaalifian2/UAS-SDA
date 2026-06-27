// api.js — API communication

'use strict';

async function fetchTracks() {
    const res = await fetch('/api/tracks');
    const data = await res.json();
    return data.tracks;
}
