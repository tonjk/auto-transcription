const recordButton = document.getElementById('recordButton');
const statusText = document.getElementById('statusText');
const transcriptionBox = document.getElementById('transcriptionBox');
const copyButton = document.getElementById('copyButton');
const micIcon = recordButton.querySelector('i');

let audioContext;
let recorder;
let input;
let isRecording = false;

// Check browser support
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusText.textContent = "Browser not supported";
    statusText.style.color = "#ef4444";
    recordButton.disabled = true;
}

recordButton.addEventListener('click', toggleRecording);
copyButton.addEventListener('click', copyToClipboard);

async function toggleRecording() {
    if (!isRecording) {
        startRecording();
    } else {
        stopRecording();
    }
}

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        input = audioContext.createMediaStreamSource(stream);
        
        // Use a ScriptProcessorNode to simulate recording (deprecated but widely supported without separate file)
        // Buffer size 4096, 1 input channel, 1 output channel
        recorder = audioContext.createScriptProcessor(4096, 1, 1);
        
        let audioData = [];
        
        recorder.onaudioprocess = (e) => {
            if (!isRecording) return;
            const channelData = e.inputBuffer.getChannelData(0);
            audioData.push(new Float32Array(channelData));
        };
        
        input.connect(recorder);
        recorder.connect(audioContext.destination);

        // UI Updates
        isRecording = true;
        recordButton.classList.add('recording');
        micIcon.className = "fa-solid fa-stop";
        statusText.textContent = "Listening...";
        statusText.style.color = "#ef4444";
        
        if (transcriptionBox.querySelector('.placeholder')) {
            transcriptionBox.innerHTML = '';
        }

        // Store references to stop later
        window.currentStream = stream;
        window.currentAudioData = audioData;

    } catch (err) {
        console.error("Error accessing microphone:", err);
        statusText.textContent = "Mic Access Denied";
        statusText.style.color = "#ef4444";
    }
}

function stopRecording() {
    isRecording = false;
    
    // Stop microphone access
    if (window.currentStream) {
        window.currentStream.getTracks().forEach(track => track.stop());
    }
    
    // Disconnect nodes
    if (input) input.disconnect();
    if (recorder) recorder.disconnect();
    
    // Process audio data
    const audioData = window.currentAudioData;
    if (audioData && audioData.length > 0) {
        const wavBlob = encodeWAV(audioData, audioContext.sampleRate);
        sendAudioToBackend(wavBlob);
    }
    
    // UI Updates
    recordButton.classList.remove('recording');
    micIcon.className = "fa-solid fa-microphone";
    statusText.textContent = "Processing...";
    statusText.style.color = "#fbbf24";
}


// --- WAV Encoding Helpers ---

function encodeWAV(audioBuffers, sampleRate) {
    const bufferLength = audioBuffers.length * audioBuffers[0].length;
    const buffer = new Float32Array(bufferLength);
    let offset = 0;
    
    // Flatten
    for (let i = 0; i < audioBuffers.length; i++) {
        buffer.set(audioBuffers[i], offset);
        offset += audioBuffers[i].length;
    }
    
    // Downsample if needed (optional, keeping it simple for now)
    // Convert to 16-bit PCM
    const wavBuffer = new ArrayBuffer(44 + buffer.length * 2);
    const view = new DataView(wavBuffer);
    
    // RIFF chunk descriptor
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + buffer.length * 2, true);
    writeString(view, 8, 'WAVE');
    
    // fmt sub-chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, 1, true); // NumChannels (1 for Mono)
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
    view.setUint16(32, 2, true); // BlockAlign (NumChannels * BitsPerSample/8)
    view.setUint16(34, 16, true); // BitsPerSample
    
    // data sub-chunk
    writeString(view, 36, 'data');
    view.setUint32(40, buffer.length * 2, true);
    
    // Write PCM samples
    floatTo16BitPCM(view, 44, buffer);
    
    return new Blob([view], { type: 'audio/wav' });
}

function floatTo16BitPCM(output, offset, input) {
    for (let i = 0; i < input.length; i++, offset += 2) {
        let s = Math.max(-1, Math.min(1, input[i]));
        s = s < 0 ? s * 0x8000 : s * 0x7FFF;
        output.setInt16(offset, s, true);
    }
}

function writeString(view, offset, string) {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
}


async function sendAudioToBackend(blob) {
    const formData = new FormData();
    formData.append("file", blob, "recording.wav");

    const loadingP = document.createElement('p');
    loadingP.className = 'loading-dots';
    loadingP.textContent = 'Transcribing';
    transcriptionBox.appendChild(loadingP);
    transcriptionBox.scrollTop = transcriptionBox.scrollHeight;

    try {
        const response = await fetch('http://localhost:8000/transcribe', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();
        
        transcriptionBox.removeChild(loadingP);
        
        const resultP = document.createElement('p');
        resultP.textContent = data.transcription;
        transcriptionBox.appendChild(resultP);
        
        statusText.textContent = "Tap to Speak";
        statusText.style.color = "var(--text-primary)";

    } catch (error) {
        console.error("Upload failed", error);
        transcriptionBox.removeChild(loadingP);
        
        const errorP = document.createElement('p');
        errorP.style.color = "#ef4444";
        errorP.textContent = "Error: Could not transcribe audio. Check backend connection.";
        transcriptionBox.appendChild(errorP);
        
        statusText.textContent = "Error";
        statusText.style.color = "#ef4444";
    }
}

function copyToClipboard() {
    const text = transcriptionBox.innerText;
    if (text && !text.includes("Your text will appear here...")) {
        navigator.clipboard.writeText(text).then(() => {
            const originalIcon = copyButton.innerHTML;
            copyButton.innerHTML = '<i class="fa-solid fa-check"></i>';
            setTimeout(() => {
                copyButton.innerHTML = originalIcon;
            }, 2000);
        });
    }
}
