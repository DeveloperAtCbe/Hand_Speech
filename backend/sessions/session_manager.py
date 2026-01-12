"""
Session Manager
Handles session creation, user tracking, and session lifecycle
"""

import random
import string
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from dataclasses import dataclass, field

@dataclass
class User:
    """Represents a user in a session"""
    user_id: str
    session_id: str
    role: str  # 'hearing_user' or 'deaf_user'
    socket_id: str
    name: str = ""  # User's display name
    joined_at: datetime = field(default_factory=datetime.now)
    
    def to_dict(self):
        return {
            'user_id': self.user_id,
            'role': self.role,
            'name': self.name,
            'joined_at': self.joined_at.isoformat()
        }

@dataclass
class Session:
    """Represents a communication session"""
    session_id: str
    code: str
    created_at: datetime = field(default_factory=datetime.now)
    is_active: bool = True
    users: List[User] = field(default_factory=list)
    
    def add_user(self, user: User):
        """Add user to session"""
        self.users.append(user)
    
    def remove_user(self, user_id: str):
        """Remove user from session"""
        self.users = [u for u in self.users if u.user_id != user_id]
        if len(self.users) == 0:
            self.is_active = False
    
    def get_user(self, user_id: str) -> Optional[User]:
        """Get user by ID"""
        for user in self.users:
            if user.user_id == user_id:
                return user
        return None
    
    def to_dict(self):
        return {
            'session_id': self.session_id,
            'code': self.code,
            'created_at': self.created_at.isoformat(),
            'is_active': self.is_active,
            'user_count': len(self.users),
            'users': [u.to_dict() for u in self.users]
        }


class SessionManager:
    """Manages all active sessions"""
    
    def __init__(self, code_length: int = 6):
        self.sessions: Dict[str, Session] = {}  # session_id -> Session
        self.session_codes: Dict[str, str] = {}  # code -> session_id
        self.user_sessions: Dict[str, str] = {}  # user_id -> session_id
        self.socket_users: Dict[str, str] = {}  # socket_id -> user_id
        self.code_length = code_length
    
    def _generate_code(self) -> str:
        """Generate unique session code"""
        while True:
            code = ''.join(random.choices(string.digits, k=self.code_length))
            if code not in self.session_codes:
                return code
    
    def create_session(self) -> Session:
        """Create new session with unique code"""
        session_id = f"session_{datetime.now().timestamp()}"
        code = self._generate_code()
        
        session = Session(session_id=session_id, code=code)
        self.sessions[session_id] = session
        self.session_codes[code] = session_id
        
        return session
    
    def get_session_by_code(self, code: str) -> Optional[Session]:
        """Get session by join code"""
        session_id = self.session_codes.get(code)
        if session_id:
            return self.sessions.get(session_id)
        return None
    
    def get_session_by_id(self, session_id: str) -> Optional[Session]:
        """Get session by ID"""
        return self.sessions.get(session_id)
    
    def add_user_to_session(self, session_id: str, user_id: str, role: str, socket_id: str, name: str = "") -> Optional[User]:
        """Add user to session"""
        session = self.sessions.get(session_id)
        if not session:
            return None
        
        user = User(
            user_id=user_id,
            session_id=session_id,
            role=role,
            socket_id=socket_id,
            name=name
        )
        
        session.add_user(user)
        self.user_sessions[user_id] = session_id
        self.socket_users[socket_id] = user_id
        
        return user
    
    def remove_user(self, user_id: str) -> Optional[Session]:
        """Remove user from their session"""
        session_id = self.user_sessions.get(user_id)
        if not session_id:
            return None
        
        session = self.sessions.get(session_id)
        if session:
            session.remove_user(user_id)
            
            # Clean up if session is empty
            if not session.is_active:
                self.session_codes.pop(session.code, None)
                self.sessions.pop(session_id, None)
        
        self.user_sessions.pop(user_id, None)
        return session
    
    def remove_user_by_socket(self, socket_id: str) -> Optional[Session]:
        """Remove user by socket ID (on disconnect)"""
        user_id = self.socket_users.pop(socket_id, None)
        if user_id:
            return self.remove_user(user_id)
        return None
    
    def get_user_session(self, user_id: str) -> Optional[Session]:
        """Get session for a user"""
        session_id = self.user_sessions.get(user_id)
        if session_id:
            return self.sessions.get(session_id)
        return None
    
    def get_session_users(self, session_id: str) -> List[User]:
        """Get all users in a session"""
        session = self.sessions.get(session_id)
        if session:
            return session.users
        return []
    
    def get_other_users(self, session_id: str, exclude_user_id: str) -> List[User]:
        """Get all users in session except specified user"""
        users = self.get_session_users(session_id)
        return [u for u in users if u.user_id != exclude_user_id]


# Global session manager instance
session_manager = SessionManager()
