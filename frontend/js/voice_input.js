/**
 * Voice Input Handler (Phase 2)
 * Handles voice recording with start/stop toggle and audio transmission
 */

class VoiceInputHandler {
    constructor() {
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.stream = null;

        this.setupEventListeners();
        console.log('VoiceInputHandler initialized');
    }

    setupEventListeners() {
        const voiceBtn = document.getElementById('voice-btn');
        if (voiceBtn) {
            voiceBtn.addEventListener('click', () => {
                if (this.isRecording) {
                    this.stopRecording();
                } else {
                    this.startRecording();
                }
            });
        }
    }

    async startRecording() {
        try {
            // Request microphone access
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    sampleRate: 16000  // Whisper works best with 16kHz
                }
            });

            // Create MediaRecorder
            this.mediaRecorder = new MediaRecorder(this.stream, {
                mimeType: 'audio/webm'
            });

            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                this.processRecording();
            };

            this.mediaRecorder.start();
            this.isRecording = true;
            this.updateButtonState();

            document.getElementById('voice-status').textContent = 'Recording...';
            console.log('Recording started');

        } catch (error) {
            console.error('Error starting recording:', error);
            showStatus('Microphone access denied or not available', 'error');
            this.isRecording = false;
            this.updateButtonState();
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.isRecording = false;
            this.updateButtonState();

            // Stop all tracks
            if (this.stream) {
                this.stream.getTracks().forEach(track => track.stop());
            }

            document.getElementById('voice-status').textContent = 'Processing...';
            console.log('Recording stopped');
        }
    }

    async processRecording() {
        try {
            // Create blob from chunks
            const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
            console.log(`Audio blob size: ${audioBlob.size} bytes`);

            // Convert to WAV format for Whisper
            const arrayBuffer = await audioBlob.arrayBuffer();
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

            console.log(`Original audio: ${audioBuffer.sampleRate}Hz, ${audioBuffer.duration.toFixed(2)}s, ${audioBuffer.numberOfChannels} channel(s)`);

            // Resample to 16kHz if needed (Whisper works best with 16kHz)
            let processedBuffer = audioBuffer;
            if (audioBuffer.sampleRate !== 16000) {
                console.log(`Resampling from ${audioBuffer.sampleRate}Hz to 16000Hz...`);
                processedBuffer = await this.resampleAudio(audioBuffer, 16000);
            }

            // Convert to WAV
            const wavBlob = this.audioBufferToWav(processedBuffer);
            console.log(`WAV blob size: ${wavBlob.size} bytes`);

            // Convert to base64
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64Audio = reader.result.split(',')[1];  // Remove data:audio/wav;base64, prefix
                console.log(`Base64 audio length: ${base64Audio.length} characters`);
                this.sendAudioToServer(base64Audio);
            };
            reader.readAsDataURL(wavBlob);

        } catch (error) {
            console.error('Error processing recording:', error);
            showStatus('Failed to process audio', 'error');
            document.getElementById('voice-status').textContent = '';
        }
    }

    async resampleAudio(audioBuffer, targetSampleRate) {
        // Create offline context for resampling
        const offlineContext = new OfflineAudioContext(
            1,  // mono
            audioBuffer.duration * targetSampleRate,
            targetSampleRate
        );

        // Create buffer source
        const source = offlineContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(offlineContext.destination);
        source.start(0);

        // Render and return resampled buffer
        return await offlineContext.startRendering();
    }

    audioBufferToWav(audioBuffer) {
        // Convert AudioBuffer to WAV format
        const numChannels = 1;  // Mono
        const sampleRate = audioBuffer.sampleRate;
        const format = 1;  // PCM
        const bitDepth = 16;

        const channelData = audioBuffer.getChannelData(0);
        const samples = new Int16Array(channelData.length);

        // Convert float32 to int16
        for (let i = 0; i < channelData.length; i++) {
            const s = Math.max(-1, Math.min(1, channelData[i]));
            samples[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        const buffer = new ArrayBuffer(44 + samples.length * 2);
        const view = new DataView(buffer);

        // WAV header
        const writeString = (offset, string) => {
            for (let i = 0; i < string.length; i++) {
                view.setUint8(offset + i, string.charCodeAt(i));
            }
        };

        writeString(0, 'RIFF');
        view.setUint32(4, 36 + samples.length * 2, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, format, true);
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * numChannels * bitDepth / 8, true);
        view.setUint16(32, numChannels * bitDepth / 8, true);
        view.setUint16(34, bitDepth, true);
        writeString(36, 'data');
        view.setUint32(40, samples.length * 2, true);

        // Write samples
        for (let i = 0; i < samples.length; i++) {
            view.setInt16(44 + i * 2, samples[i], true);
        }

        return new Blob([buffer], { type: 'audio/wav' });
    }

    sendAudioToServer(base64Audio) {
        console.log('Sending audio to server...');

        window.socketClient.sendVoice(base64Audio);

        document.getElementById('voice-status').textContent = 'Sent! Waiting for transcription...';

        // Clear status after 3 seconds
        setTimeout(() => {
            document.getElementById('voice-status').textContent = '';
        }, 3000);
    }

    updateButtonState() {
        const voiceBtn = document.getElementById('voice-btn');
        const icon = voiceBtn.querySelector('.icon');
        const label = voiceBtn.querySelector('.label');

        if (this.isRecording) {
            voiceBtn.classList.add('recording');
            voiceBtn.style.background = '#DC2626'; // Darker red when recording
            icon.textContent = '⏹️';
            label.textContent = 'Stop Recording';
        } else {
            voiceBtn.classList.remove('recording');
            voiceBtn.style.background = '#EF4444'; // Normal red
            icon.textContent = '🎤';
            label.textContent = 'Start Recording';
        }
    }
}

// Global voice input handler
window.voiceInputHandler = new VoiceInputHandler();
