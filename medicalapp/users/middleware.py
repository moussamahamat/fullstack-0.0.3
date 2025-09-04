
import logging
from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin
from django.core.cache import cache
from .security import SecurityManager

logger = logging.getLogger(__name__)

class ProductionSecurityMiddleware(MiddlewareMixin):
    """Enhanced security middleware for production environment"""
    
    def process_request(self, request):
        # Get client IP
        client_ip = self.get_client_ip(request)
        
        # Check if IP is blocked
        if SecurityManager.is_ip_blocked(client_ip):
            logger.warning(f"Blocked IP attempted access: {client_ip}")
            return JsonResponse({
                'error': 'Access denied',
                'message': 'Your IP has been temporarily blocked due to suspicious activity'
            }, status=403)
        
        # Enhanced rate limiting: defer to DRF throttling for API routes
        # Apply only to non-API paths to avoid duplication
        if not request.path.startswith('/api/') and SecurityManager.is_rate_limited(client_ip, 'request'):
            SecurityManager.log_security_event(
                'RATE_LIMIT_EXCEEDED',
                {'ip': client_ip, 'path': request.path, 'method': request.method},
            )
            # Escalate to temporary IP block for repeated violations
            violations = cache.get(f"rate_violations:{client_ip}", 0)
            if violations >= 3:
                SecurityManager.block_ip(client_ip, 3600)  # 1 hour block
            else:
                cache.set(f"rate_violations:{client_ip}", violations + 1, 3600)
            
            return JsonResponse({
                'error': 'Rate limit exceeded',
                'message': 'Too many requests. Please try again later.'
            }, status=429)
        
        # Validate request headers for API endpoints
        if request.path.startswith('/api/'):
            if not self.validate_api_request(request):
                return JsonResponse({
                    'error': 'Invalid request',
                    'message': 'Request validation failed'
                }, status=400)
        
        return None
    
    def process_response(self, request, response):
        # Add comprehensive security headers
        response['X-Content-Type-Options'] = 'nosniff'
        response['X-Frame-Options'] = 'DENY'
        response['X-XSS-Protection'] = '1; mode=block'
        response['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response['Permissions-Policy'] = 'geolocation=(), microphone=(), camera=()'
        response['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload'
        
        # Enhanced CSP for production
        csp_policy = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: https:; "
            "font-src 'self' https:; "
            "connect-src 'self' https:; "
            "frame-ancestors 'none';"
        )
        response['Content-Security-Policy'] = csp_policy
        
        return response
    
    def get_client_ip(self, request):
        """Get real client IP address with proxy support"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            # Take the first IP in case of multiple proxies
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
    
    def validate_api_request(self, request):
        """Validate API request headers and structure"""
        # Check for required headers on sensitive endpoints
        sensitive_paths = ['/api/auth/', '/api/users/', '/api/token/']
        
        if any(request.path.startswith(path) for path in sensitive_paths):
            # Require proper Content-Type for POST/PUT requests
            if request.method in ['POST', 'PUT', 'PATCH']:
                content_type = request.META.get('CONTENT_TYPE', '')
                if not content_type.startswith('application/json'):
                    return False
            
            # Check for User-Agent (basic bot detection)
            user_agent = request.META.get('HTTP_USER_AGENT', '')
            if not user_agent or len(user_agent) < 10:
                return False
        
        return True
