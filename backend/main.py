import os
import datetime
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

LOGS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "logs")
os.makedirs(LOGS_DIR, exist_ok=True)

class LogData(BaseModel):
    text: str

@app.post("/api/log")
async def log_transcription(data: LogData):
    if not data.text.strip():
        return {"status": "ignored", "message": "Empty text"}
    
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"{timestamp}.txt"
    filepath = os.path.join(LOGS_DIR, filename)
    
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(data.text)
    
    return {"status": "success", "file": filename}

# Get the absolute path to the frontend directory
# Assuming this file is in backend/ and frontend/ is a sibling directory
current_dir = os.path.dirname(os.path.abspath(__file__))
frontend_path = os.path.join(current_dir, "..", "frontend")

# Serve the frontend directory
# 'html=True' allows serving index.html automatically at the root URL
if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")
else:
    print(f"Warning: Frontend directory not found at {frontend_path}")

@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "Thai Voice Transcription App is running"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
