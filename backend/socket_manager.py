"""
WebSocket Event Manager
Handles all Socket.IO events for real-time communication
"""

from flask_socketio import emit, join_room, leave_room
from flask import request
import logging

from sessions.session_manager import session_manager
from config import Config

logger = logging.getLogger(__name__)


def register_socket_events(socketio):
    """Register all Socket.IO event handlers"""
    
    @socketio.on('connect')
    def handle_connect():
        """Handle client connection"""
        logger.info(f"Client connected: {request.sid}")
        emit('connected', {'status': 'success', 'socket_id': request.sid})
    
    @socketio.on('disconnect')
    def handle_disconnect():
        """Handle client disconnection"""
        logger.info(f"Client disconnected: {request.sid}")
        
        # Remove user from session
        session = session_manager.remove_user_by_socket(request.sid)
        if session:
            # Notify other users in session
            emit('user_left', {
                'session_id': session.session_id,
                'active_users': len(session.users)
            }, room=session.session_id, skip_sid=request.sid)
    
    @socketio.on('create_session')
    def handle_create_session():
        """Create new session"""
        try:
            session = session_manager.create_session()
            logger.info(f"Session created: {session.code}")
            
            emit('session_created', {
                'status': 'success',
                'session_id': session.session_id,
                'code': session.code
            })
        except Exception as e:
            logger.error(f"Error creating session: {e}")
            emit('error', {'message': 'Failed to create session'})
    
    @socketio.on('join_session')
    def handle_join_session(data):
        """Join existing session"""
        try:
            code = data.get('code')
            user_id = data.get('user_id')
            role = data.get('role')  # 'hearing_user' or 'deaf_user'
            name = data.get('name', '')  # User's display name
            
            if not all([code, user_id, role]):
                emit('error', {'message': 'Missing required fields'})
                return
            
            # Validate role
            if role not in [Config.ROLE_HEARING, Config.ROLE_DEAF]:
                emit('error', {'message': 'Invalid role'})
                return
            
            # Get session
            session = session_manager.get_session_by_code(code)
            if not session:
                emit('error', {'message': 'Session not found'})
                return
            
            # Add user to session
            user = session_manager.add_user_to_session(
                session.session_id,
                user_id,
                role,
                request.sid,
                name
            )
            
            if not user:
                emit('error', {'message': 'Failed to join session'})
                return
            
            # Join Socket.IO room
            join_room(session.session_id)
            
            logger.info(f"User {name} ({user_id}) joined session {code} as {role}")
            
            # Notify user
            emit('session_joined', {
                'status': 'success',
                'session_id': session.session_id,
                'user_id': user_id,
                'role': role,
                'session_info': session.to_dict()
            })
            
            # Notify other users
            emit('user_joined', {
                'user_id': user_id,
                'name': name,
                'role': role,
                'active_users': len(session.users)
            }, room=session.session_id, skip_sid=request.sid)
            
        except Exception as e:
            logger.error(f"Error joining session: {e}")
            emit('error', {'message': 'Failed to join session'})
    
    @socketio.on('send_text')
    def handle_send_text(data):
        """Handle text message"""
        try:
            user_id = data.get('user_id')
            text = data.get('text')
            
            if not all([user_id, text]):
                emit('error', {'message': 'Missing required fields'})
                return
            
            # Get user's session
            session = session_manager.get_user_session(user_id)
            if not session:
                emit('error', {'message': 'Not in a session'})
                return
            
            user = session.get_user(user_id)
            if not user:
                emit('error', {'message': 'User not found'})
                return
            
            logger.info(f"Text from {user.name} ({user_id}, {user.role}): {text}")
            
            # Process based on sender role
            if user.role == Config.ROLE_HEARING:
                # Hearing user: generate tokens for deaf user to see signs
                from pipelines.hearing_pipeline import hearing_pipeline
                result = hearing_pipeline.process_text(text)
                
                # Broadcast message to all users in session with tokens
                emit('receive_message', {
                    'sender_id': user_id,
                    'sender_name': user.name,
                    'sender_role': user.role,
                    'text': text,
                    'normalized_text': result.get('normalized_text', text),
                    'tokens': result.get('tokens', []),
                    'token_count': result.get('token_count', 0),
                    'total_duration': result.get('total_duration', 0),
                    'type': 'text'
                }, room=session.session_id)
            else:
                # Deaf user: generate tokens so they can replay their own messages
                # Hearing user will get text/TTS, deaf user can replay signs
                from pipelines.hearing_pipeline import hearing_pipeline
                result = hearing_pipeline.process_text(text)
                
                # Broadcast message to all users in session WITH tokens
                emit('receive_message', {
                    'sender_id': user_id,
                    'sender_name': user.name,
                    'sender_role': user.role,
                    'text': text,
                    'normalized_text': result.get('normalized_text', text),
                    'tokens': result.get('tokens', []),  # Include tokens for replay
                    'token_count': result.get('token_count', 0),
                    'total_duration': result.get('total_duration', 0),
                    'type': 'fingerspelling'
                }, room=session.session_id)
            
        except Exception as e:
            logger.error(f"Error sending text: {e}")
            import traceback
            traceback.print_exc()
            emit('error', {'message': 'Failed to send message'})
    
    @socketio.on('send_voice')
    def handle_send_voice(data):
        """Handle voice input (Phase 2)"""
        try:
            import base64
            from pipelines.hearing_pipeline import hearing_pipeline
            
            user_id = data.get('user_id')
            audio_base64 = data.get('audio')  # Base64 encoded audio
            
            if not all([user_id, audio_base64]):
                emit('error', {'message': 'Missing required fields'})
                return
            
            # Get user's session
            session = session_manager.get_user_session(user_id)
            if not session:
                emit('error', {'message': 'Not in a session'})
                return
            
            user = session.get_user(user_id)
            if not user:
                emit('error', {'message': 'User not found'})
                return
            
            # Decode audio
            try:
                audio_bytes = base64.b64decode(audio_base64)
                logger.info(f"Received audio from {user.name}: {len(audio_bytes)} bytes")
            except Exception as e:
                logger.error(f"Failed to decode audio: {e}")
                emit('error', {'message': 'Invalid audio data'})
                return
            
            logger.info(f"Processing voice from {user.name} ({user_id})...")
            
            # Process through hearing pipeline
            result = hearing_pipeline.process_audio(audio_bytes)
            
            if not result['success']:
                logger.error(f"Voice processing failed: {result.get('error', 'Unknown error')}")
                emit('error', {'message': 'Voice processing failed', 'details': result.get('error', '')})
                return
            
            logger.info(f"✓ Transcription successful!")
            logger.info(f"  Original text: '{result['original_text']}'")
            logger.info(f"  Normalized text: '{result['normalized_text']}'")
            logger.info(f"  Detected language: {result.get('language', 'unknown')}")
            logger.info(f"  Token count: {result['token_count']}")
            
            # Broadcast message with tokens to all users in session
            emit('receive_message', {
                'sender_id': user_id,
                'sender_name': user.name,
                'sender_role': user.role,
                'text': result['original_text'],
                'normalized_text': result['normalized_text'],
                'tokens': result['tokens'],
                'token_count': result['token_count'],
                'total_duration': result['total_duration'],
                'type': 'voice'
            }, room=session.session_id)
            
        except Exception as e:
            logger.error(f"Error processing voice: {e}")
            import traceback
            traceback.print_exc()
            emit('error', {'message': 'Failed to process voice'})
    
    @socketio.on('send_gesture_frame')
    def handle_send_gesture_frame(data):
        """Handle gesture frame (Phase 3)"""
        # Placeholder for Phase 3
        emit('error', {'message': 'Gesture input not yet implemented'})
