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
        stopRecordingState();
    } else {
        // Clear previous session if starting new? 
        // Or append? Let's clear for cleaner "session" feel or keep?
        // Usually users expect clear on new recording or append. 
        // Let's keep previous text if they hit record again, so we don't wipe it out accidentally.
        // Wait, 'finalTranscript' variable holds the state.
        
        // If the box is empty/placeholder, clear finalTranscript
        if (transcriptionBox.innerText.trim() === "Your text will appear here...") {
             finalTranscript = '';
        }

        recognition.start();
    }
}

function stopRecordingState() {
    isRecording = false;
    recordButton.classList.remove('recording');
    micIcon.className = "fa-solid fa-microphone";
    statusText.textContent = "Tap to Speak";
    statusText.style.color = "var(--text-primary)";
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
