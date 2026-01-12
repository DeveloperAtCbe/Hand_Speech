# Backend Configuration
import os

class Config:
    """Application configuration"""
    
    # Flask
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    DEBUG = True
    
    # SocketIO
    SOCKETIO_CORS_ALLOWED_ORIGINS = "*"  # Restrict in production
    SOCKETIO_PING_TIMEOUT = 60
    SOCKETIO_PING_INTERVAL = 25
    
    # Session
    SESSION_TIMEOUT_MINUTES = 30
    SESSION_CODE_LENGTH = 6
    
    # ML Models
    WHISPER_MODEL = "base"  # Options: tiny, base, small, medium, large
    WHISPER_DEVICE = "cpu"  # Use "cuda" if GPU available
    
    MEDIAPIPE_MODEL_COMPLEXITY = 0  # 0 or 1 (0 is faster)
    MEDIAPIPE_MIN_DETECTION_CONFIDENCE = 0.5
    MEDIAPIPE_MIN_TRACKING_CONFIDENCE = 0.5
    
    # Performance
    GESTURE_FPS_LIMIT = 10  # Max frames per second for gesture processing
    AUDIO_CHUNK_DURATION_SEC = 3  # Max audio chunk duration
    
    # Token Types
    TOKEN_TYPE_PHRASE = "PHRASE"
    TOKEN_TYPE_WORD = "WORD"
    TOKEN_TYPE_ALPHABET = "ALPHABET"
    TOKEN_TYPE_NUMBER = "NUMBER"
    TOKEN_TYPE_PAUSE = "PAUSE"
    
    # User Roles
    ROLE_HEARING = "hearing_user"  # Voice/text input
    ROLE_DEAF = "deaf_user"  # Sign/text input
    
    # Paths
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    AVATAR_SCHEMA_PATH = os.path.join(BASE_DIR, 'avatar', 'sign_schema.json')
    PHRASE_DICT_PATH = os.path.join(BASE_DIR, 'language', 'phrases.json')
    
    # Latency Target
    TARGET_LATENCY_MS = 1500  # End-to-end latency goal
