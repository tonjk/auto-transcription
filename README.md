# Thai Voice Auto-Transcription Web App

This is a modern web application that records your voice and auto-transcribes it into Thai text using Python backend.

## ✨ Features

- **Premium UI**: Glassmorphism design with smooth animations.
- **Thai Language Support**: Specifically tuned for `th-TH`.
- **No Heavy Dependencies**: Does not require `ffmpeg` installed on the system (WAV encoding happens in the browser).

## 🚀 Getting Started

### Prerequisites

- Python 3.8+
- Internet connection (for Google Speech API)

### 1. Setup Backend

1. Navigate to the backend directory:

   ```bash
   cd backend
   ```

2. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

3. Start the server:
   ```bash
   uvicorn main:app --reload
   ```
   The backend will start at `http://127.0.0.1:8000`.

### 2. Setup Frontend

1. Open a new terminal and navigate to the frontend directory:

   ```bash
   cd frontend
   ```

2. Open `index.html` in your browser.

   **Recommended**: Serve it with a simple server to avoid browser permission issues:

   ```bash
   python -m http.server 3000
   ```

   Then open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Usage

1. Click the large **Microphone** button.
2. Allow microphone access when prompted.
3. Speak in Thai.
4. Click the button again to stop.
5. Watch the transcription appear instantly!

## 🛠 Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (Native Audio API)
- **Backend**: FastAPI, Google SpeechRecognition
