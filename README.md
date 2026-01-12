# Assistive Communication Platform

Real-time bidirectional communication system enabling voice-based and sign-based users to communicate naturally.

## 🎯 Project Status

**Current Phase**: Phase 2 - Voice Pipeline ✅  
**Next Phase**: Phase 3 - Sign Language Input (Hand Tracking + Gesture Recognition)

## 📋 Features

### Phase 1 (Completed)
- ✅ Session creation with 6-digit codes
- ✅ Multi-user session management
- ✅ Real-time text messaging via WebSockets
- ✅ Role-based UI (Hearing User / Deaf User)
- ✅ Modern, accessible web interface

### Phase 2 (Completed)
- ✅ Speech-to-Text (Whisper integration)
- ✅ Text normalization and phrase matching
- ✅ Token generation (phrase + alphabet fallback)
- ✅ Avatar rendering (ASL images/videos)
- ✅ Voice input pipeline
- ✅ Message replay feature

### Phase 3 (Planned)
- ⏳ Hand tracking (MediaPipe)
- ⏳ Gesture classification
- ⏳ Sign-to-text pipeline
- ⏳ Optional Text-to-Speech

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Modern web browser (Chrome, Edge, Firefox)

### Installation

1. **Clone or navigate to project directory**
```bash
cd d:/VoxaSign
```

2. **Set up Python virtual environment**
```bash
python -m venv venv
venv\Scripts\activate  # Windows
```

3. **Install dependencies**
```bash
pip install flask flask-socketio flask-cors python-socketio
```

4. **Run the application**
```bash
cd backend
python app.py
```

5. **Open in browser**
```
http://localhost:5000
```

## 📁 Project Structure

```
VoxaSign/
├── backend/
│   ├── app.py                    # Flask + SocketIO server
│   ├── config.py                 # Configuration constants
│   ├── socket_manager.py         # WebSocket event handlers
│   ├── sessions/
│   │   └── session_manager.py    # Session and user management
│   ├── utils/
│   │   └── logger.py             # Logging utility
│   ├── pipelines/                # (Phase 2+)
│   ├── ml/                       # (Phase 2+)
│   ├── language/                 # (Phase 2+)
│   └── avatar/                   # (Phase 2+)
│
└── frontend/
    ├── index.html                # Main application page
    ├── css/
    │   └── styles.css            # Design system
    └── js/
        ├── app.js                # Application entry point
        ├── socket.js             # WebSocket client
        ├── ui_state.js           # UI state management
        ├── session.js            # Session logic
        ├── voice_input.js        # (Phase 2)
        └── sign_input.js         # (Phase 3)
```

## 🎮 How to Use

### Creating a Session
1. Click "Create New Session"
2. Enter your name
3. Select your communication mode:
   - **Voice & Text**: For hearing/speaking users
   - **Sign & Text**: For deaf/sign language users
4. Share the 6-digit code with others

### Joining a Session
1. Click "Join Existing Session"
2. Enter the 6-digit session code
3. Enter your name
4. Select your communication mode
5. Start communicating!

### Sending Messages
- Type in the text input field and press Enter or click "Send"
- Messages appear in real-time for all session participants

## 🏗️ Architecture

### Backend (Python + Flask)
- **Flask**: Web server and API
- **Flask-SocketIO**: Real-time WebSocket communication
- **Session Manager**: In-memory session and user tracking

### Frontend (Vanilla JavaScript)
- **Socket.IO Client**: WebSocket connection
- **Modular Architecture**: Separate concerns (UI, session, input)
- **State Machine**: Clean screen transitions

### Communication Flow (Phase 1)
```
User A (Text) → WebSocket → Backend → WebSocket → User B (Display)
```

## 🔧 Configuration

Edit `backend/config.py` to customize:
- Session timeout duration
- WebSocket settings
- ML model parameters (Phase 2+)
- Performance limits

## 🎯 Design Philosophy

1. **Honest Limitations**: No false AI promises
2. **Deterministic**: Predictable, reliable behavior
3. **Accessibility-First**: High contrast, clear UI
4. **Performance**: <1.5s end-to-end latency target
5. **Production-Ready**: Not a demo, a real assistive tool

## 📝 Development Roadmap

- [x] Phase 1: Session management + text messaging
- [x] Phase 2: Voice input + token generation + avatar + replay
- [ ] Phase 3: Sign language input + gesture recognition
- [ ] Phase 4: Optimization + browser compatibility + documentation

## ⚠️ Known Limitations

- **Phase 2**: Voice-to-sign working, sign-to-text coming in Phase 3
- **Desktop-First**: Mobile browser support planned for later
- **In-Memory Sessions**: Sessions reset on server restart (database coming later)
- **No Authentication**: Simple name-based identification (sufficient for v1)

## 🤝 Contributing

This is an assistive technology project. Contributions should prioritize:
- Accessibility
- Reliability over features
- Clear, maintainable code
- Honest documentation

## 📄 License

[Add your license here]

## 🙏 Acknowledgments

Built with:
- Flask & Flask-SocketIO
- Socket.IO
- (Phase 2+) OpenAI Whisper, MediaPipe, Three.js
