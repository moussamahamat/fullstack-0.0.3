import hashlib
import hmac
import time
import secrets
import re
from datetime import datetime, timedelta
from typing import Dict, Optional, Tuple
from django.core.cache import cache
from django.conf import settings
from django.http import JsonResponse
from django.utils.html import escape
from django.core.exceptions import ValidationError
import logging

logger = logging.getLogger(__name__)

class SecurityManager:
    """Centralized security management for authentication and requests"""

    # Rate limiting constants - Enhanced for production
    MAX_LOGIN_ATTEMPTS = 3
    LOGIN_LOCKOUT_DURATION = 1800  # 30 minutes
    MAX_REQUESTS_PER_MINUTE = 30
    MAX_PASSWORD_RESET_ATTEMPTS = 2
    MAX_REGISTRATION_ATTEMPTS = 3
    REGISTRATION_LOCKOUT_DURATION = 3600  # 1 hour

    # Password security - Enhanced for production
    MIN_PASSWORD_LENGTH = 14  # Increased for better security
    MAX_PASSWORD_LENGTH = 256
    MIN_UNIQUE_CHARACTERS = 8
    REQUIRE_ALL_CHARACTER_TYPES = True
    PASSWORD_COMPLEXITY_PATTERNS = {
        'uppercase': r'[A-Z]',
        'lowercase': r'[a-z]',
        'digit': r'\d',
        'special': r'[!@#$%^&*(),.?":{}|<>]'
    }

    # Session security
    SESSION_TIMEOUT = 1800  # 30 minutes
    MAX_CONCURRENT_SESSIONS = 3

    @staticmethod
    def generate_secure_token(length: int = 32) -> str:
        """Generate cryptographically secure random token"""
        return secrets.token_urlsafe(length)

    @staticmethod
    def hash_password_with_salt(password: str, salt: str = None) -> Tuple[str, str]:
        """Hash password with salt using PBKDF2"""
        if not salt:
            salt = secrets.token_hex(32)

        hashed = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            salt.encode('utf-8'),
            100000  # iterations
        )
        return hashed.hex(), salt

    @staticmethod
    def verify_password(password: str, hashed: str, salt: str) -> bool:
        """Verify password against hash"""
        new_hash, _ = SecurityManager.hash_password_with_salt(password, salt)
        return hmac.compare_digest(new_hash, hashed)

    @staticmethod
    def validate_password_strength(password: str) -> Dict[str, any]:
        """Validate password meets security requirements"""
        errors = []

        if len(password) < SecurityManager.MIN_PASSWORD_LENGTH:
            errors.append(f"Password must be at least {SecurityManager.MIN_PASSWORD_LENGTH} characters")

        if len(password) > SecurityManager.MAX_PASSWORD_LENGTH:
            errors.append(f"Password must be no more than {SecurityManager.MAX_PASSWORD_LENGTH} characters")

        for name, pattern in SecurityManager.PASSWORD_COMPLEXITY_PATTERNS.items():
            if not re.search(pattern, password):
                errors.append(f"Password must contain at least one {name} character")

        # Check for common patterns (4+ consecutive identical characters)
        if re.search(r'(.)\1{3,}', password):
            errors.append("Password cannot contain 4 or more consecutive identical characters")

        # Check for sequential characters
        if any(password[i:i+3] in '0123456789abcdefghijklmnopqrstuvwxyz' for i in range(len(password)-2)):
            errors.append("Password cannot contain sequential characters")

        return {
            'is_valid': len(errors) == 0,
            'errors': errors,
            'strength_score': SecurityManager._calculate_password_strength(password)
        }

    @staticmethod
    def _calculate_password_strength(password: str) -> int:
        """Calculate password strength score (0-100)"""
        score = 0

        # Length bonus
        score += min(len(password) * 2, 40)

        # Character variety bonus
        for pattern in SecurityManager.PASSWORD_COMPLEXITY_PATTERNS.values():
            if re.search(pattern, password):
                score += 10

        # Unique characters bonus
        unique_chars = len(set(password))
        score += min(unique_chars * 2, 20)

        return min(score, 100)

    @staticmethod
    def sanitize_input(input_data: str) -> str:
        """Sanitize user input to prevent XSS"""
        if not isinstance(input_data, str):
            return str(input_data)

        # HTML escape
        sanitized = escape(input_data)

        # Remove potentially dangerous characters
        sanitized = re.sub(r'[<>"\'\\/]', '', sanitized)

        return sanitized.strip()

    @staticmethod
    def is_rate_limited(identifier: str, action: str = 'request') -> bool:
        """Check if identifier is rate limited for specific action"""
        cache_key = f"rate_limit:{action}:{identifier}"
        current_time = int(time.time())
        window_start = current_time - 60  # 1 minute window

        # Get current requests in window
        requests = cache.get(cache_key, [])
        requests = [req_time for req_time in requests if req_time > window_start]

        # Check limits based on action
        if action == 'login':
            limit = SecurityManager.MAX_LOGIN_ATTEMPTS
            if len(requests) >= limit:
                return True
        elif action == 'request':
            limit = SecurityManager.MAX_REQUESTS_PER_MINUTE
            if len(requests) >= limit:
                return True

        # Add current request
        requests.append(current_time)
        cache.set(cache_key, requests, 60)

        return False

    @staticmethod
    def block_ip(ip_address: str, duration: int = None) -> None:
        """Block IP address for specified duration"""
        if duration is None:
            duration = SecurityManager.LOGIN_LOCKOUT_DURATION

        cache_key = f"blocked_ip:{ip_address}"
        cache.set(cache_key, True, duration)

        logger.warning(f"IP {ip_address} blocked for {duration} seconds")

    @staticmethod
    def is_ip_blocked(ip_address: str) -> bool:
        """Check if IP address is blocked"""
        cache_key = f"blocked_ip:{ip_address}"
        return cache.get(cache_key, False)

    @staticmethod
    def validate_csrf_token(request_token: str, session_token: str) -> bool:
        """Validate CSRF token"""
        if not request_token or not session_token:
            return False
        return hmac.compare_digest(request_token, session_token)

    @staticmethod
    def detect_suspicious_activity(user_id: str, ip_address: str, user_agent: str) -> bool:
        """Detect suspicious login activity"""
        cache_key = f"user_activity:{user_id}"
        activity = cache.get(cache_key, {})

        current_time = datetime.now()

        # Check for multiple IP addresses
        recent_ips = activity.get('ips', [])
        recent_ips = [entry for entry in recent_ips 
                     if datetime.fromisoformat(entry['timestamp']) > current_time - timedelta(hours=1)]

        unique_ips = set(entry['ip'] for entry in recent_ips)
        if len(unique_ips) > 3:  # More than 3 IPs in 1 hour
            return True

        # Check for multiple user agents
        recent_agents = activity.get('user_agents', [])
        recent_agents = [entry for entry in recent_agents 
                        if datetime.fromisoformat(entry['timestamp']) > current_time - timedelta(hours=1)]

        unique_agents = set(entry['agent'] for entry in recent_agents)
        if len(unique_agents) > 2:  # More than 2 user agents in 1 hour
            return True

        # Update activity
        recent_ips.append({'ip': ip_address, 'timestamp': current_time.isoformat()})
        recent_agents.append({'agent': user_agent, 'timestamp': current_time.isoformat()})

        activity.update({
            'ips': recent_ips[-10:],  # Keep last 10 entries
            'user_agents': recent_agents[-10:]
        })

        cache.set(cache_key, activity, 3600)  # Cache for 1 hour

        return False

    @staticmethod
    def log_security_event(event_type: str, details: Dict, severity: str = 'INFO') -> None:
        """Log security events"""
        log_data = {
            'timestamp': datetime.now().isoformat(),
            'event_type': event_type,
            'severity': severity,
            'details': details
        }

        if severity == 'CRITICAL':
            logger.critical(f"Security Event: {log_data}")
        elif severity == 'WARNING':
            logger.warning(f"Security Event: {log_data}")
        else:
            logger.info(f"Security Event: {log_data}")

    # ---- Password reset token helpers (migrated from utils) ----
    @staticmethod
    def generate_password_reset_token(user_id: int) -> str:
        """Generate a secure password reset token tied to a user id with 1h expiry."""
        token = SecurityManager.generate_secure_token(48)
        expiry = datetime.now() + timedelta(hours=1)
        cache.set(
            f"pwd_reset:{token}",
            {
                'user_id': user_id,
                'created_at': datetime.now().isoformat(),
                'expires_at': expiry.isoformat(),
            },
            timeout=3600,
        )
        return token

    @staticmethod
    def verify_password_reset_token(token: str) -> Optional[int]:
        """Verify password reset token; return associated user_id or None if invalid/expired."""
        data = cache.get(f"pwd_reset:{token}")
        if not data:
            return None
        try:
            expires_at = datetime.fromisoformat(data['expires_at'])
        except Exception:
            cache.delete(f"pwd_reset:{token}")
            return None
        if datetime.now() > expires_at:
            cache.delete(f"pwd_reset:{token}")
            return None
        return data.get('user_id')

    @staticmethod
    def invalidate_password_reset_token(token: str) -> None:
        """Invalidate a password reset token after use."""
        cache.delete(f"pwd_reset:{token}")

    @classmethod
    def get_failed_attempts(cls, email):
        """Get failed login attempts for email"""
        try:
            from .models import User
            user = User.objects.get(email=email)
            return user.failed_login_attempts
        except User.DoesNotExist:
            return 0

    @classmethod
    def increment_failed_attempts(cls, email):
        """Increment failed login attempts"""
        try:
            from .models import User
            user = User.objects.get(email=email)
            user.increment_failed_login()
            return user.failed_login_attempts
        except User.DoesNotExist:
            return 0

    @classmethod
    def reset_failed_attempts(cls, email):
        """Reset failed login attempts"""
        try:
            from .models import User
            user = User.objects.get(email=email)
            user.reset_failed_login_attempts()
        except User.DoesNotExist:
            pass

    @classmethod
    def lock_account(cls, email, duration_minutes=15):
        """Lock account for specified duration"""
        try:
            from .models import User
            user = User.objects.get(email=email)
            user.lock_account(duration_minutes)
        except User.DoesNotExist:
            pass


class SecurityMiddleware:
    """Middleware for request security"""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Get client IP
        ip_address = self.get_client_ip(request)

        # Check if IP is blocked
        if SecurityManager.is_ip_blocked(ip_address):
            return JsonResponse({
                'error': 'Access denied',
                'message': 'Your IP has been temporarily blocked'
            }, status=403)

        # Rate limiting (skip in development, and exempt auth cookie-refresh to avoid lockouts)
        from django.conf import settings
        if not settings.DEBUG:
            # Exempt refresh endpoint from global IP rate limiting
            if not request.path.endswith('/api/auth/cookie-refresh/'):
                if SecurityManager.is_rate_limited(ip_address):
                    SecurityManager.log_security_event(
                        'RATE_LIMIT_EXCEEDED',
                        {'ip': ip_address, 'path': request.path}
                    )
                    return JsonResponse({
                        'error': 'Rate limit exceeded',
                        'message': 'Too many requests. Please try again later.'
                    }, status=429)

        # Add security headers
        response = self.get_response(request)

        response['X-Content-Type-Options'] = 'nosniff'
        response['X-Frame-Options'] = 'DENY'
        response['X-XSS-Protection'] = '1; mode=block'
        response['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response['Content-Security-Policy'] = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"

        return response

    def get_client_ip(self, request):
        """Get real client IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


def require_secure_request(view_func):
    """Decorator for additional security checks on views"""
    def wrapper(request, *args, **kwargs):
        # Check for HTTPS in production
        if not settings.DEBUG and not request.is_secure():
            return JsonResponse({
                'error': 'HTTPS required',
                'message': 'This endpoint requires a secure connection'
            }, status=400)

        # Validate request headers
        if not request.META.get('HTTP_USER_AGENT'):
            return JsonResponse({
                'error': 'Invalid request',
                'message': 'User agent required'
            }, status=400)

        return view_func(request, *args, **kwargs)

    return wrapper