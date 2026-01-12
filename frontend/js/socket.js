/**
 * WebSocket Client
 * Manages Socket.IO connection and events
 */

class SocketClient {
    constructor() {
        this.socket = null;
        this.connected = false;
        this.sessionId = null;
        this.userId = null;
        this.userRole = null;
    }

    connect() {
        // Connect to backend (adjust URL for production)
        this.socket = io('http://localhost:5000');

        // Connection events
        this.socket.on('connect', () => {
            console.log('Connected to server');
            this.connected = true;
        });

        this.socket.on('connected', (data) => {
            console.log('Server confirmed connection:', data);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.connected = false;
            showStatus('Disconnected from server', 'error');
        });

        // Session events
        this.socket.on('session_created', (data) => {
            console.log('Session created:', data);
            this.sessionId = data.session_id;
            window.sessionManager.handleSessionCreated(data);
        });

        this.socket.on('session_joined', (data) => {
            console.log('Session joined:', data);
            this.sessionId = data.session_id;
            this.userId = data.user_id;
            this.userRole = data.role;
            window.sessionManager.handleSessionJoined(data);
        });

        this.socket.on('user_joined', (data) => {
            console.log('User joined:', data);
            showStatus(`User joined (${data.active_users} active)`, 'success');
        });

        this.socket.on('user_left', (data) => {
            console.log('User left:', data);
            showStatus(`User left (${data.active_users} active)`, 'error');
        });

        // Message events
        this.socket.on('receive_message', (data) => {
            console.log('Message received:', data);
            window.sessionManager.handleMessageReceived(data);
        });

        // Error events
        this.socket.on('error', (data) => {
            console.error('Socket error:', data);
            showStatus(data.message || 'An error occurred', 'error');
        });
    }

    // Session methods
    createSession() {
        if (!this.connected) {
            showStatus('Not connected to server', 'error');
            return;
        }
        this.socket.emit('create_session');
    }

    joinSession(code, userId, role) {
        if (!this.connected) {
            showStatus('Not connected to server', 'error');
            return;
        }
        this.socket.emit('join_session', {
            code: code,
            user_id: userId,
            role: role,
            name: window.sessionManager.userName  // Include user's name
        });
    }

    // Message methods
    sendText(text) {
        if (!this.connected || !this.userId) {
            showStatus('Not connected to session', 'error');
            return;
        }
        this.socket.emit('send_text', {
            user_id: this.userId,
            text: text
        });
    }

    sendVoice(audioData) {
        if (!this.connected || !this.userId) {
            showStatus('Not connected to session', 'error');
            return;
        }
        this.socket.emit('send_voice', {
            user_id: this.userId,
            audio: audioData
        });
    }

    sendGestureFrame(frameData) {
        if (!this.connected || !this.userId) {
            showStatus('Not connected to session', 'error');
            return;
        }
        this.socket.emit('send_gesture_frame', {
            user_id: this.userId,
            frame: frameData
        });
    }
}

// Global socket client instance
window.socketClient = new SocketClient();
