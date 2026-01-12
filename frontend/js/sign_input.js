/**
 * Sign Input Handler (Phase 3)
 * Handles webcam capture and gesture recognition using MediaPipe Hands
 */

class SignInputHandler {
    constructor() {
        this.webcamActive = false;
        this.stream = null;
        this.hands = null;
        this.camera = null;
        this.videoElement = null;
        this.canvasElement = null;
        this.canvasCtx = null;

        // Gesture recognition
        this.currentLetter = null;
        this.lastAddedLetter = null;
        this.letterHoldFrames = 0;
        this.framesRequired = 15; // Hold for ~0.5 seconds at 30fps
        this.wordBuffer = '';

        // UI elements
        this.currentLetterDisplay = null;
        this.wordBufferDisplay = null;
        this.signStatus = null;

        console.log('SignInputHandler initialized (Phase 3)');

        this.setupEventListeners();
    }

    setupEventListeners() {
        const toggleBtn = document.getElementById('toggle-webcam-btn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                if (this.webcamActive) {
                    this.stopWebcam();
                } else {
                    this.startWebcam();
                }
            });
        }

        // Space button
        const spaceBtn = document.getElementById('add-space-btn');
        if (spaceBtn) {
            spaceBtn.addEventListener('click', () => {
                this.addSpace();
            });
        }

        // Backspace button
        const backspaceBtn = document.getElementById('backspace-btn');
        if (backspaceBtn) {
            backspaceBtn.addEventListener('click', () => {
                this.backspace();
            });
        }

        // Send message button
        const sendBtn = document.getElementById('send-sign-message-btn');
        if (sendBtn) {
            sendBtn.addEventListener('click', () => {
                this.sendMessage();
            });
        }
    }

    async startWebcam() {
        try {
            // Get UI elements
            this.videoElement = document.getElementById('webcam');
            this.canvasElement = document.getElementById('gesture-overlay');
            this.canvasCtx = this.canvasElement.getContext('2d');
            this.currentLetterDisplay = document.getElementById('current-letter-display');
            this.wordBufferDisplay = document.getElementById('word-buffer-display');
            this.signStatus = document.getElementById('sign-status');

            // Set canvas size to match video
            this.canvasElement.width = 640;
            this.canvasElement.height = 480;

            // Initialize MediaPipe Hands
            this.hands = new Hands({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
                }
            });

            this.hands.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.7,
                minTrackingConfidence: 0.7
            });

            this.hands.onResults(this.onHandsResults.bind(this));

            // Start camera
            this.camera = new Camera(this.videoElement, {
                onFrame: async () => {
                    await this.hands.send({ image: this.videoElement });
                },
                width: 640,
                height: 480
            });

            await this.camera.start();
            this.webcamActive = true;

            // Update UI
            document.getElementById('toggle-webcam-btn').textContent = 'Stop Webcam';
            document.getElementById('add-space-btn').style.display = 'inline-flex';
            document.getElementById('backspace-btn').style.display = 'inline-flex';
            document.getElementById('send-sign-message-btn').style.display = 'inline-flex';
            this.signStatus.textContent = 'Webcam active - Start signing!';
            this.signStatus.style.color = '#10B981';

            console.log('Webcam started successfully');
        } catch (error) {
            console.error('Error starting webcam:', error);
            this.signStatus.textContent = 'Error: Could not access webcam';
            this.signStatus.style.color = '#EF4444';
        }
    }

    stopWebcam() {
        if (this.camera) {
            this.camera.stop();
            this.camera = null;
        }

        if (this.hands) {
            this.hands.close();
            this.hands = null;
        }

        this.webcamActive = false;

        // Clear canvas
        if (this.canvasCtx) {
            this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
        }

        // Update UI
        document.getElementById('toggle-webcam-btn').textContent = 'Start Webcam';
        document.getElementById('add-space-btn').style.display = 'none';
        document.getElementById('backspace-btn').style.display = 'none';
        document.getElementById('send-sign-message-btn').style.display = 'none';
        this.signStatus.textContent = 'Webcam stopped';
        this.signStatus.style.color = '#6B7280';
        this.currentLetterDisplay.textContent = '-';

        console.log('Webcam stopped');
    }

    onHandsResults(results) {
        // Clear canvas
        this.canvasCtx.save();
        this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
        this.canvasCtx.drawImage(results.image, 0, 0, this.canvasElement.width, this.canvasElement.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];

            // Draw hand landmarks
            drawConnectors(this.canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 2 });
            drawLandmarks(this.canvasCtx, landmarks, { color: '#FF0000', lineWidth: 1, radius: 3 });

            // Classify gesture
            const letter = window.gestureClassifier.classify(landmarks);

            if (letter) {
                this.currentLetterDisplay.textContent = letter;
                this.currentLetterDisplay.style.color = '#4F46E5';

                // Check if same letter is being held
                if (letter === this.currentLetter) {
                    // Same letter, increment hold frames
                    this.letterHoldFrames++;
                } else {
                    // Different letter, reset counter
                    this.currentLetter = letter;
                    this.letterHoldFrames = 1;
                }

                // Add letter if held long enough and not already added
                if (this.letterHoldFrames >= this.framesRequired && letter !== this.lastAddedLetter) {
                    this.addLetter(letter);
                    this.lastAddedLetter = letter;
                }
            } else {
                this.currentLetterDisplay.textContent = '-';
                this.currentLetterDisplay.style.color = '#6B7280';
                this.currentLetter = null;
                this.letterHoldFrames = 0;
            }
        } else {
            // No hand detected
            this.currentLetterDisplay.textContent = '-';
            this.currentLetterDisplay.style.color = '#6B7280';
            this.currentLetter = null;
            this.letterHoldFrames = 0;
        }

        this.canvasCtx.restore();
    }

    addLetter(letter) {
        this.wordBuffer += letter;
        this.wordBufferDisplay.textContent = this.wordBuffer;
        console.log('Added letter:', letter, '| Word:', this.wordBuffer);

        // Visual feedback
        this.currentLetterDisplay.style.animation = 'none';
        setTimeout(() => {
            this.currentLetterDisplay.style.animation = 'pulse 0.3s ease';
        }, 10);
    }

    addSpace() {
        this.wordBuffer += ' ';
        this.wordBufferDisplay.textContent = this.wordBuffer;
        this.lastAddedLetter = null; // Reset to allow same letter after space
        console.log('Added space | Word:', this.wordBuffer);
    }

    backspace() {
        this.wordBuffer = this.wordBuffer.slice(0, -1);
        this.wordBufferDisplay.textContent = this.wordBuffer;
        this.lastAddedLetter = null; // Reset to allow re-adding deleted letter
        console.log('Backspace | Word:', this.wordBuffer);
    }

    sendMessage() {
        const message = this.wordBuffer.trim();

        if (!message) {
            this.signStatus.textContent = 'Cannot send empty message';
            this.signStatus.style.color = '#EF4444';
            setTimeout(() => {
                this.signStatus.textContent = 'Webcam active - Start signing!';
                this.signStatus.style.color = '#10B981';
            }, 2000);
            return;
        }

        // Send via WebSocket
        window.socketClient.sendText(message);

        // Clear buffer
        this.wordBuffer = '';
        this.wordBufferDisplay.textContent = '';
        this.lastAddedLetter = null;

        // Feedback
        this.signStatus.textContent = `Sent: "${message}"`;
        this.signStatus.style.color = '#10B981';
        setTimeout(() => {
            this.signStatus.textContent = 'Webcam active - Start signing!';
        }, 2000);

        console.log('Sent message:', message);
    }
}

// Global sign input handler
window.signInputHandler = new SignInputHandler();
