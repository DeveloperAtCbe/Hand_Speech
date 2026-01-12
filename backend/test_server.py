"""
Test script to verify Flask server starts correctly
"""

import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    print("Testing imports...")
    from config import Config
    print("✓ Config imported")
    
    from sessions.session_manager import session_manager
    print("✓ Session manager imported")
    
    from socket_manager import register_socket_events
    print("✓ Socket manager imported")
    
    from utils.logger import setup_logger
    print("✓ Logger imported")
    
    print("\nAll imports successful!")
    print("\nStarting Flask app...")
    
    from app import app, socketio
    print("✓ Flask app created")
    
    print("\n" + "="*50)
    print("Server starting on http://localhost:5000")
    print("="*50 + "\n")
    
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)
    
except Exception as e:
    print(f"\n✗ Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
