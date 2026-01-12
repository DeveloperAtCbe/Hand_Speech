/**
 * Session Manager
 * Handles session creation, joining, and messaging
 */

class SessionManager {
    constructor() {
        this.sessionCode = null;
        this.sessionId = null;
        this.userId = null;
        this.userRole = null;
        this.userName = null;
        this.selectedRole = null;

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Landing screen
        document.getElementById('create-session-btn').addEventListener('click', () => {
            window.uiState.showCreate();
        });

        document.getElementById('join-session-btn').addEventListener('click', () => {
            window.uiState.showJoin();
        });

        // Create screen
        document.getElementById('back-from-create-btn').addEventListener('click', () => {
            window.uiState.showLanding();
        });

        // Role selection for create
        document.querySelectorAll('#create-screen .role-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove previous selection
                document.querySelectorAll('#create-screen .role-btn').forEach(b => {
                    b.classList.remove('selected');
                });

                // Select this role
                btn.classList.add('selected');
                this.selectedRole = btn.dataset.role;

                // Create session if name is already entered
                const name = document.getElementById('creator-name').value.trim();
                if (name && !this.sessionCode) {
                    this.createSession(name, this.selectedRole);
                }
            });
        });

        // Trigger session creation on name input
        document.getElementById('creator-name').addEventListener('input', (e) => {
            const name = e.target.value.trim();
            if (name && this.selectedRole && !this.sessionCode) {
                this.createSession(name, this.selectedRole);
            }
        });

        // Join screen
        document.getElementById('back-from-join-btn').addEventListener('click', () => {
            window.uiState.showLanding();
        });

        // Join button
        const joinSubmitBtn = document.getElementById('join-session-submit-btn');

        // Enable/disable join button based on form completion
        const checkJoinFormComplete = () => {
            const code = document.getElementById('join-code').value.trim();
            const name = document.getElementById('joiner-name').value.trim();
            const roleSelected = this.selectedRole !== null;

            if (code.length === 6 && name && roleSelected) {
                joinSubmitBtn.disabled = false;
            } else {
                joinSubmitBtn.disabled = true;
            }
        };

        joinSubmitBtn.addEventListener('click', () => {
            const code = document.getElementById('join-code').value.trim();
            const name = document.getElementById('joiner-name').value.trim();

            if (code.length === 6 && name && this.selectedRole) {
                this.joinSession(code, name, this.selectedRole);
            }
        });

        // Role selection for join
        document.querySelectorAll('#join-screen .role-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove previous selection
                document.querySelectorAll('#join-screen .role-btn').forEach(b => {
                    b.classList.remove('selected');
                });

                // Select this role
                btn.classList.add('selected');
                this.selectedRole = btn.dataset.role;

                // Check if form is complete
                checkJoinFormComplete();
            });
        });

        // Update button state on input
        document.getElementById('join-code').addEventListener('input', checkJoinFormComplete);
        document.getElementById('joiner-name').addEventListener('input', checkJoinFormComplete);

        // Communication screen
        document.getElementById('send-text-btn').addEventListener('click', () => {
            this.sendTextMessage();
        });

        document.getElementById('text-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendTextMessage();
            }
        });

        document.getElementById('leave-session-btn').addEventListener('click', () => {
            this.leaveSession();
        });
    }

    createSession(name, role) {
        this.userName = name;
        this.userRole = role;
        window.socketClient.createSession();
    }

    handleSessionCreated(data) {
        this.sessionCode = data.code;
        this.sessionId = data.session_id;

        // Show and update session code display
        const codeDisplay = document.getElementById('session-code-display');
        codeDisplay.style.display = 'block';
        document.getElementById('session-code').textContent = data.code;

        // Auto-join the created session
        this.userId = `user_${Date.now()}`;
        window.socketClient.joinSession(data.code, this.userId, this.userRole);
    }

    joinSession(code, name, role) {
        console.log(`Attempting to join session: code=${code}, name=${name}, role=${role}`);
        this.userName = name;
        this.userRole = role;
        this.userId = `user_${Date.now()}`;

        window.socketClient.joinSession(code, this.userId, role);
    }

    handleSessionJoined(data) {
        this.sessionId = data.session_id;
        this.sessionCode = data.code || this.sessionCode;

        // Update UI
        document.getElementById('active-session-code').textContent = this.sessionCode;
        document.getElementById('user-role-badge').textContent =
            this.userRole === 'hearing_user' ? '🎤 Voice & Text' : '👋 Sign & Text';

        // Show appropriate input controls
        if (this.userRole === 'hearing_user') {
            document.getElementById('voice-input-container').style.display = 'block';
            document.getElementById('sign-input-container').style.display = 'none';
        } else {
            document.getElementById('voice-input-container').style.display = 'none';
            document.getElementById('sign-input-container').style.display = 'block';
        }

        // Clear message area
        const messageArea = document.getElementById('message-area');
        messageArea.innerHTML = '<div class="message-placeholder">Connected! Start communicating...</div>';

        // Transition to communication screen
        window.uiState.showComm();

        showStatus('Connected to session', 'success');
    }

    sendTextMessage() {
        const input = document.getElementById('text-input');
        const text = input.value.trim();

        if (!text) return;

        window.socketClient.sendText(text);
        input.value = '';
    }

    handleMessageReceived(data) {
        const messageArea = document.getElementById('message-area');

        // Remove placeholder if present
        const placeholder = messageArea.querySelector('.message-placeholder');
        if (placeholder) {
            placeholder.remove();
        }

        // Create message element
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message';

        // Mark own messages
        if (data.sender_id === this.userId) {
            messageDiv.classList.add('own');
        }

        // Display sender's name or "You" for own messages
        const senderLabel = data.sender_id === this.userId ? 'You' :
            (data.sender_name || 'Unknown User');

        messageDiv.innerHTML = `
            <div class="message-sender">${senderLabel}</div>
            <div class="message-text">${this.escapeHtml(data.text)}</div>
        `;

        // Add replay button ONLY for deaf users if tokens are available
        // Deaf users can replay both received and sent messages
        // Hearing users don't need replay (they get TTS instead)
        if (this.userRole === 'deaf_user' && data.tokens && data.tokens.length > 0) {
            // Store tokens and text as data attributes
            messageDiv.setAttribute('data-tokens', JSON.stringify(data.tokens));
            messageDiv.setAttribute('data-original-text', data.text);

            // Create replay button
            const replayBtn = document.createElement('button');
            replayBtn.className = 'replay-btn';
            replayBtn.title = 'Replay signs';
            replayBtn.innerHTML = '🔄';

            // Add click handler
            replayBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const tokens = JSON.parse(messageDiv.getAttribute('data-tokens'));
                const originalText = messageDiv.getAttribute('data-original-text');
                console.log('Replaying message:', originalText);
                window.avatarRenderer.showTokens(tokens, originalText);
            });

            messageDiv.appendChild(replayBtn);
        }

        messageArea.appendChild(messageDiv);

        // Scroll to bottom
        messageArea.scrollTop = messageArea.scrollHeight;

        // Show avatar display ONLY for DEAF users receiving messages (not their own)
        // Deaf users need sign language, hearing users need speech (TTS)
        if (data.tokens && data.tokens.length > 0 &&
            data.sender_id !== this.userId &&
            this.userRole === 'deaf_user') {
            console.log('Displaying avatar for deaf user:', data.tokens);
            window.avatarRenderer.showTokens(data.tokens, data.text);
        }

        // Text-to-Speech for HEARING users receiving messages
        // Hearing users hear the message spoken aloud
        if (data.sender_id !== this.userId && this.userRole === 'hearing_user') {
            console.log('Playing TTS for hearing user:', data.text);
            const utterance = new SpeechSynthesisUtterance(data.text);
            utterance.rate = 1.0; // Normal speed
            utterance.pitch = 1.0; // Normal pitch
            utterance.volume = 1.0; // Full volume
            window.speechSynthesis.speak(utterance);
        }
    }

    leaveSession() {
        // Reload page to reset state
        window.location.reload();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Global session manager
window.sessionManager = new SessionManager();
