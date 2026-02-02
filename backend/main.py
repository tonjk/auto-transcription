import os
import speech_recognition as sr
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import shutil
import uuid

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def transcribe_audio(file_path, language="th-TH"):
    r = sr.Recognizer()
    try:
        # Load audio file (must be WAV/AIFF/FLAC)
        with sr.AudioFile(file_path) as source:
            # Record the audio from the file
            audio_data = r.record(source)
            # Transcribe
            text = r.recognize_google(audio_data, language=language)
            return text
    except sr.UnknownValueError:
        return ""  # Retrieve empty string if nothing recognized
    except sr.RequestError as e:
        return f"API Error: {e}"
    except ValueError as e:
         return f"Audio format error: {e}"
    except Exception as e:
        return f"Error: {e}"

@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    # Generate unique filename with .wav extension (frontend sends wav)
    filename = f"{uuid.uuid4()}.wav"
    file_path = os.path.join(UPLOAD_DIR, filename)
    
    try:
        # Save uploaded file directly
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Transcribe directly without conversion
        transcription = transcribe_audio(file_path, language="th-TH")
        
        if not transcription:
            transcription = "(No speech detected)"
            
        return {"transcription": transcription}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Cleanup
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except:
                pass

@app.get("/")
def read_root():
    return {"message": "Thai Voice Transcription API is running"}
