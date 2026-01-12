"""
Flask Application Bootstrap
Main entry point for the assistive communication platform
"""

import os
from flask import Flask, render_template
from flask_socketio import SocketIO
from flask_cors import CORS

from config import Config
from socket_manager import register_socket_events
from utils.logger import setup_logger

# Initialize logger
logger = setup_logger(__name__)

# Get absolute paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, '..', 'frontend')

# Initialize Flask app
app = Flask(__name__, 
            static_folder=FRONTEND_DIR,
            static_url_path='',
            template_folder=FRONTEND_DIR)
app.config.from_object(Config)

# Enable CORS
CORS(app)

# Initialize SocketIO
socketio = SocketIO(
    app,
    cors_allowed_origins=Config.SOCKETIO_CORS_ALLOWED_ORIGINS,
    ping_timeout=Config.SOCKETIO_PING_TIMEOUT,
    ping_interval=Config.SOCKETIO_PING_INTERVAL
)

# Register WebSocket events
register_socket_events(socketio)

@app.route('/')
def index():
    """Serve landing page"""
    return render_template('landing.html')

@app.route('/app')
def app_page():
    """Serve main application page"""
    return render_template('index.html')

@app.route('/health')
def health():
    """Health check endpoint"""
    return {'status': 'healthy', 'service': 'assistive-communication-platform'}

if __name__ == '__main__':
    logger.info("Starting Assistive Communication Platform")
    logger.info(f"Whisper model: {Config.WHISPER_MODEL}")
    logger.info(f"Target latency: {Config.TARGET_LATENCY_MS}ms")
    
    socketio.run(
        app,
        host='0.0.0.0',
        port=5000,
        debug=Config.DEBUG
    )
