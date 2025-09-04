from django.contrib.auth.backends import BaseBackend
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.utils import timezone
from datetime import timedelta
import logging
from .security import SecurityManager

logger = logging.getLogger(__name__)
User = get_user_model()

class SecureAuthenticationBackend(BaseBackend):
    """Enhanced authentication backend with security features"""

    def authenticate(self, request, email=None, password=None, **kwargs):
        if email is None or password is None:
            return None

        # Get client info
        ip_address = self.get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')

        # Check rate limiting
        if SecurityManager.is_rate_limited(email, 'login'):
            SecurityManager.log_security_event(
                'LOGIN_RATE_LIMITED',
                {'email': email, 'ip': ip_address},
                'WARNING'
            )
            return None

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Still check password to prevent timing attacks
            SecurityManager.hash_password_with_salt(password)
            SecurityManager.log_security_event(
                'LOGIN_FAILED_INVALID_USER',
                {'email': email, 'ip': ip_address},
                'WARNING'
            )
            return None

        # Check if account is locked
        if self.is_account_locked(user):
            SecurityManager.log_security_event(
                'LOGIN_ATTEMPT_LOCKED_ACCOUNT',
                {'user_id': user.id, 'email': email, 'ip': ip_address},
                'WARNING'
            )
            return None

        # Verify password
        if not user.check_password(password):
            self.handle_failed_login(user, ip_address)
            return None

        # Check for suspicious activity
        if SecurityManager.detect_suspicious_activity(str(user.id), ip_address, user_agent):
            SecurityManager.log_security_event(
                'SUSPICIOUS_LOGIN_DETECTED',
                {'user_id': user.id, 'ip': ip_address, 'user_agent': user_agent},
                'CRITICAL'
            )
            # Could implement additional verification here

        # Successful login
        self.handle_successful_login(user, ip_address)

        return user

    def get_user(self, user_id):
        try:
            return User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return None

    def get_client_ip(self, request):
        """Get real client IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

    def is_account_locked(self, user):
        """Check if user account is locked due to failed attempts"""
        from django.core.cache import cache
        cache_key = f"failed_logins:{user.id}"
        failed_attempts = cache.get(cache_key, 0)
        return failed_attempts >= SecurityManager.MAX_LOGIN_ATTEMPTS

    def handle_failed_login(self, user, ip_address):
        """Handle failed login attempt"""
        from django.core.cache import cache
        cache_key = f"failed_logins:{user.id}"
        failed_attempts = cache.get(cache_key, 0) + 1

        # Lock account if too many failures
        if failed_attempts >= SecurityManager.MAX_LOGIN_ATTEMPTS:
            cache.set(cache_key, failed_attempts, SecurityManager.LOGIN_LOCKOUT_DURATION)
            SecurityManager.log_security_event(
                'ACCOUNT_LOCKED',
                {'user_id': user.id, 'ip': ip_address, 'attempts': failed_attempts},
                'CRITICAL'
            )
        else:
            cache.set(cache_key, failed_attempts, 300)  # 5 minutes

        SecurityManager.log_security_event(
            'LOGIN_FAILED',
            {'user_id': user.id, 'ip': ip_address, 'attempts': failed_attempts},
            'WARNING'
        )

    def handle_successful_login(self, user, ip_address):
        """Handle successful login"""
        from django.core.cache import cache
        # Clear failed login attempts
        cache_key = f"failed_logins:{user.id}"
        cache.delete(cache_key)

        # Update last login
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])

        SecurityManager.log_security_event(
            'LOGIN_SUCCESS',
            {'user_id': user.id, 'ip': ip_address},
            'INFO'
        )