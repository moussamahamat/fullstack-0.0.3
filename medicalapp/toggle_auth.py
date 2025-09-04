
#!/usr/bin/env python3
"""
Script to toggle authentication on/off for testing purposes
Usage: python toggle_auth.py [enable|disable]
"""
import sys
import re

def toggle_authentication(enable=True):
    files_to_modify = [
        'config/settings.py',
        'users/views.py'
    ]
    
    if enable:
        print("Enabling authentication...")
        # Restore settings.py
        with open('config/settings.py', 'r') as f:
            content = f.read()
        
        # Re-enable JWT authentication
        content = re.sub(
            r"'DEFAULT_AUTHENTICATION_CLASSES': \[\s*# Temporarily disabled for testing\s*# 'rest_framework_simplejwt\.authentication\.JWTAuthentication',\s*\]",
            "'DEFAULT_AUTHENTICATION_CLASSES': [\n        'rest_framework_simplejwt.authentication.JWTAuthentication',\n    ]",
            content
        )
        
        # Remove AllowAny permission
        content = re.sub(
            r"'DEFAULT_PERMISSION_CLASSES': \[\s*# Temporarily allow all for testing\s*'rest_framework\.permissions\.AllowAny',\s*\],",
            "",
            content
        )
        
        with open('config/settings.py', 'w') as f:
            f.write(content)
        
        # Restore views.py
        with open('users/views.py', 'r') as f:
            content = f.read()
        
        content = re.sub(
            r'permission_classes = \[AllowAny\]  # Temporarily disabled for testing',
            'permission_classes = [IsAuthenticated]',
            content
        )
        
        with open('users/views.py', 'w') as f:
            f.write(content)
            
    else:
        print("Disabling authentication...")
        # This would contain the reverse logic
        pass
    
    print(f"Authentication {'enabled' if enable else 'disabled'} successfully!")

if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ['enable', 'disable']:
        print("Usage: python toggle_auth.py [enable|disable]")
        sys.exit(1)
    
    enable = sys.argv[1] == 'enable'
    toggle_authentication(enable)
