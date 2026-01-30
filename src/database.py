"""Database abstraction layer for session storage."""
from typing import Dict, Any, Optional
import json
import pickle
from src.config import settings
from src.logger import logger

# Try to import Redis, fall back to in-memory if not available
try:
    import redis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False
    logger.warning("Redis not available - falling back to in-memory storage")


class SessionStorage:
    """Abstract session storage interface."""
    
    def get(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Get session data by ID."""
        raise NotImplementedError
    
    def set(self, session_id: str, data: Dict[str, Any], ttl: Optional[int] = None) -> bool:
        """Set session data with optional TTL (time to live in seconds)."""
        raise NotImplementedError
    
    def delete(self, session_id: str) -> bool:
        """Delete session data."""
        raise NotImplementedError
    
    def exists(self, session_id: str) -> bool:
        """Check if session exists."""
        raise NotImplementedError
    
    def list_all(self) -> Dict[str, Dict[str, Any]]:
        """List all sessions (for intelligence report)."""
        raise NotImplementedError


class InMemoryStorage(SessionStorage):
    """In-memory session storage (fallback)."""
    
    def __init__(self):
        self._sessions: Dict[str, Dict[str, Any]] = {}
        logger.info("Using in-memory session storage")
    
    def get(self, session_id: str) -> Optional[Dict[str, Any]]:
        return self._sessions.get(session_id)
    
    def set(self, session_id: str, data: Dict[str, Any], ttl: Optional[int] = None) -> bool:
        self._sessions[session_id] = data
        return True
    
    def delete(self, session_id: str) -> bool:
        if session_id in self._sessions:
            del self._sessions[session_id]
            return True
        return False
    
    def exists(self, session_id: str) -> bool:
        return session_id in self._sessions
    
    def list_all(self) -> Dict[str, Dict[str, Any]]:
        return self._sessions.copy()


class RedisStorage(SessionStorage):
    """Redis-based session storage."""
    
    def __init__(self, redis_url: Optional[str] = None):
        if not REDIS_AVAILABLE:
            raise ImportError("Redis is not installed. Install with: pip install redis hiredis")
        
        redis_url = redis_url or settings.database_url
        if not redis_url:
            raise ValueError("DATABASE_URL must be set for Redis storage")
        
        try:
            self.client = redis.from_url(redis_url, decode_responses=False)
            # Test connection
            self.client.ping()
            logger.info(f"Connected to Redis: {redis_url}")
        except Exception as e:
            logger.error(f"Failed to connect to Redis: {e}")
            raise
    
    def _serialize(self, data: Dict[str, Any]) -> bytes:
        """Serialize session data to bytes."""
        return pickle.dumps(data)
    
    def _deserialize(self, data: bytes) -> Dict[str, Any]:
        """Deserialize session data from bytes."""
        return pickle.loads(data)
    
    def get(self, session_id: str) -> Optional[Dict[str, Any]]:
        try:
            key = f"swarmguard:session:{session_id}"
            data = self.client.get(key)
            if data:
                return self._deserialize(data)
            return None
        except Exception as e:
            logger.error(f"Redis get error for session {session_id}: {e}", exc_info=True)
            return None
    
    def set(self, session_id: str, data: Dict[str, Any], ttl: Optional[int] = None) -> bool:
        try:
            key = f"swarmguard:session:{session_id}"
            serialized = self._serialize(data)
            if ttl:
                self.client.setex(key, ttl, serialized)
            else:
                # Default TTL: 24 hours
                self.client.setex(key, 86400, serialized)
            return True
        except Exception as e:
            logger.error(f"Redis set error for session {session_id}: {e}", exc_info=True)
            return False
    
    def delete(self, session_id: str) -> bool:
        try:
            key = f"swarmguard:session:{session_id}"
            return bool(self.client.delete(key))
        except Exception as e:
            logger.error(f"Redis delete error for session {session_id}: {e}", exc_info=True)
            return False
    
    def exists(self, session_id: str) -> bool:
        try:
            key = f"swarmguard:session:{session_id}"
            return bool(self.client.exists(key))
        except Exception as e:
            logger.error(f"Redis exists error for session {session_id}: {e}", exc_info=True)
            return False
    
    def list_all(self) -> Dict[str, Dict[str, Any]]:
        """List all sessions by scanning Redis keys."""
        try:
            sessions = {}
            pattern = "swarmguard:session:*"
            for key in self.client.scan_iter(match=pattern):
                session_id = key.decode().replace("swarmguard:session:", "")
                data = self.get(session_id)
                if data:
                    sessions[session_id] = data
            return sessions
        except Exception as e:
            logger.error(f"Redis list_all error: {e}", exc_info=True)
            return {}


def get_session_storage() -> SessionStorage:
    """
    Factory function to get the appropriate session storage.
    
    Returns:
        SessionStorage instance (Redis if available, otherwise in-memory)
    """
    # Try Redis first if configured
    if settings.database_url and REDIS_AVAILABLE:
        try:
            return RedisStorage(settings.database_url)
        except Exception as e:
            logger.warning(f"Failed to initialize Redis storage: {e}. Falling back to in-memory storage.")
            return InMemoryStorage()
    
    # Fall back to in-memory
    return InMemoryStorage()


# Global session storage instance
session_storage: Optional[SessionStorage] = None


def get_storage() -> SessionStorage:
    """Get or initialize the global session storage instance."""
    global session_storage
    if session_storage is None:
        session_storage = get_session_storage()
    return session_storage
