from flask import Flask, render_template, jsonify, send_from_directory
import os

app = Flask(__name__)

# Daftar lagu dari folder static
TRACKS = [
    {
        "id": 1,
        "title": "Lamunan",
        "artist": "Unknown Artist",
        "file": "lamunan.mp3",
        "duration": "0:00",
        "cover": "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=400&fit=crop&q=80",
        "queue_type": "regular"
    },
    {
        "id": 2,
        "title": "Semua Lagu Cinta Terdengar Sama",
        "artist": "Unknown Artist",
        "file": "semua lagu cinta terdengar sama.mp3",
        "duration": "0:00",
        "cover": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop&q=80",
        "queue_type": "priority"
    },
    {
        "id": 3,
        "title": "Takdire Pisah",
        "artist": "Unknown Artist",
        "file": "takdire pisah.mp3",
        "duration": "0:00",
        "cover": "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=400&h=400&fit=crop&q=80",
        "queue_type": "regular"
    },
    {
        "id": 4,
        "title": "Tamu Undangan",
        "artist": "Unknown Artist",
        "file": "tamu undangan.mp3",
        "duration": "0:00",
        "cover": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&h=400&fit=crop&q=80",
        "queue_type": "regular"
    },
]

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/tracks')
def get_tracks():
    return jsonify({"tracks": TRACKS})

@app.route('/static/<path:filename>')
def serve_static(filename):
    return send_from_directory('static', filename)

if __name__ == '__main__':
    app.run(debug=True)
