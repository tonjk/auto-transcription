const recordButton = document.getElementById('recordButton');
const statusText = document.getElementById('statusText');
const transcriptionBox = document.getElementById('transcriptionBox');
const copyButton = document.getElementById('copyButton');
const micIcon = recordButton.querySelector('i');

let recognition;
let isRecording = false;
let finalTranscript = '';

// Check browser support for Web Speech API
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'th-TH'; // Thai language

    recognition.onstart = () => {
        isRecording = true;
        recordButton.classList.add('recording');
        micIcon.className = "fa-solid fa-stop";
        statusText.textContent = "Listening...";
        statusText.style.color = "#ef4444";
        
        // If placeholder exists, clear it
        if (transcriptionBox.querySelector('.placeholder')) {
            transcriptionBox.innerHTML = '';
        }
    };

    recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        statusText.textContent = "Error: " + event.error;
        statusText.style.color = "#ef4444";
        stopRecordingState();
    };

    recognition.onend = () => {
        if (isRecording) {
            // connection closed automatically, maybe restart?
            // For now, let's just stop the UI state unless we want 'always listening'
            // check if it was stopped manually or not
            // implementation choice: if user didn't click stop, we could restart
            // But usually 'onend' means it's done. 
            // We'll update the UI to stopped state.
             stopRecordingState();
        }
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }

        // Update UI
        // We render final transcript + interim
        transcriptionBox.innerHTML = '';
        
        if (finalTranscript) {
            const finalP = document.createElement('span');
            finalP.textContent = finalTranscript;
            transcriptionBox.appendChild(finalP);
        }

        if (interimTranscript) {
            const interimSpan = document.createElement('span');
            interimSpan.className = 'interim';
            interimSpan.textContent = interimTranscript;
            transcriptionBox.appendChild(interimSpan);
        }
        
        // Auto scroll to bottom
        transcriptionBox.scrollTop = transcriptionBox.scrollHeight;
    };

} else {
    statusText.textContent = "Browser not supported";
    statusText.style.color = "#ef4444";
    recordButton.disabled = true;
    console.log("Web Speech API not supported");
}

recordButton.addEventListener('click', toggleRecording);
copyButton.addEventListener('click', copyToClipboard);

function toggleRecording() {
    if (isRecording) {
        recognition.stop();
        // stopRecordingState is called by recognition.onend effectively
    } else {
        // Clear previous session for a fresh start
        finalTranscript = '';
        transcriptionBox.innerHTML = '';
        
        recognition.start();
    }
}

async function stopRecordingState() {
    const textToLog = finalTranscript.trim();
    
    isRecording = false;
    recordButton.classList.remove('recording');
    micIcon.className = "fa-solid fa-microphone";
    statusText.textContent = "Tap to Speak";
    statusText.style.color = "var(--text-primary)";

    // Send to backend if there's content
    if (textToLog) {
        await sendLogToBackend(textToLog);
    }
}

async function sendLogToBackend(text) {
    try {
        const response = await fetch('/api/log', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text: text })
        });
        
        const data = await response.json();
        console.log("Logged to backend:", data);
        
        // Show a temporary "Saved" status
        const originalStatus = statusText.textContent;
        statusText.textContent = "✓ Saved to logs";
        statusText.style.color = "#10b981";
        setTimeout(() => {
            if (!isRecording) {
                statusText.textContent = originalStatus;
                statusText.style.color = "var(--text-primary)";
            }
        }, 2000);

    } catch (err) {
        console.error("Failed to log to backend:", err);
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
