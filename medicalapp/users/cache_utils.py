"""
Cache utilities for improved backend performance
"""
from django.core.cache import cache, caches
from django.core.cache.utils import make_template_fragment_key
from django.conf import settings
from functools import wraps
import hashlib
import json
from typing import Any, Optional, Dict, List
import logging

logger = logging.getLogger(__name__)

# Cache keys
CACHE_KEYS = {
    'user_profile': 'user_profile_{user_id}',
    'doctor_availability': 'doctor_availability_{doctor_id}_{date}',
    'appointment_list': 'appointment_list_{user_id}_{role}',
    'lab_results': 'lab_results_{patient_id}',
    'prescriptions': 'prescriptions_{patient_id}',
    'billing_records': 'billing_records_{patient_id}',
    'hospital_info': 'hospital_info_{hospital_id}',
    'department_list': 'department_list_{hospital_id}',
    'service_types': 'service_types_{department_id}',
    'working_hours': 'working_hours_{doctor_id}',
    'break_times': 'break_times_{doctor_id}',
    'patient_medical_records': 'patient_medical_records_{patient_id}',
    'doctor_list': 'doctor_list_{department_id}',
    'appointment_slots': 'appointment_slots_{doctor_id}_{date}',
}

# Cache timeouts (in seconds)
CACHE_TIMEOUTS = {
    'user_profile': 900,  # 15 minutes
    'doctor_availability': 300,  # 5 minutes
    'appointment_list': 60,  # 1 minute
    'lab_results': 3600,  # 1 hour
    'prescriptions': 3600,  # 1 hour
    'billing_records': 1800,  # 30 minutes
    'hospital_info': 7200,  # 2 hours
    'department_list': 3600,  # 1 hour
    'service_types': 3600,  # 1 hour
    'working_hours': 86400,  # 24 hours
    'break_times': 86400,  # 24 hours
    'patient_medical_records': 1800,  # 30 minutes
    'doctor_list': 3600,  # 1 hour
    'appointment_slots': 300,  # 5 minutes
}


class CacheManager:
    """Centralized cache management for the medical app"""
    
    @staticmethod
    def get_cache_key(key_template: str, **kwargs) -> str:
        """Generate a cache key from template and parameters"""
        return key_template.format(**kwargs)
    
    @staticmethod
    def get_api_cache():
        """Get the API cache backend"""
        return caches['api_cache']
    
    @staticmethod
    def get_database_cache():
        """Get the database cache backend"""
        return caches['database_cache']
    
    @staticmethod
    def get_default_cache():
        """Get the default cache backend"""
        return cache
    
    @staticmethod
    def cache_user_profile(user_id: int, data: Dict[str, Any]) -> bool:
        """Cache user profile data"""
        try:
            key = CacheManager.get_cache_key(CACHE_KEYS['user_profile'], user_id=user_id)
            CacheManager.get_api_cache().set(key, data, CACHE_TIMEOUTS['user_profile'])
            return True
        except Exception as e:
            logger.error(f"Failed to cache user profile {user_id}: {e}")
            return False
    
    @staticmethod
    def get_user_profile(user_id: int) -> Optional[Dict[str, Any]]:
        """Get cached user profile data"""
        try:
            key = CacheManager.get_cache_key(CACHE_KEYS['user_profile'], user_id=user_id)
            return CacheManager.get_api_cache().get(key)
        except Exception as e:
            logger.error(f"Failed to get cached user profile {user_id}: {e}")
            return None
    
    @staticmethod
    def invalidate_user_profile(user_id: int) -> bool:
        """Invalidate user profile cache"""
        try:
            key = CacheManager.get_cache_key(CACHE_KEYS['user_profile'], user_id=user_id)
            CacheManager.get_api_cache().delete(key)
            return True
        except Exception as e:
            logger.error(f"Failed to invalidate user profile cache {user_id}: {e}")
            return False
    
    @staticmethod
    def cache_doctor_availability(doctor_id: int, date: str, data: Dict[str, Any]) -> bool:
        """Cache doctor availability data"""
        try:
            key = CacheManager.get_cache_key(
                CACHE_KEYS['doctor_availability'], 
                doctor_id=doctor_id, 
                date=date
            )
            CacheManager.get_api_cache().set(key, data, CACHE_TIMEOUTS['doctor_availability'])
            return True
        except Exception as e:
            logger.error(f"Failed to cache doctor availability {doctor_id}-{date}: {e}")
            return False
    
    @staticmethod
    def get_doctor_availability(doctor_id: int, date: str) -> Optional[Dict[str, Any]]:
        """Get cached doctor availability data"""
        try:
            key = CacheManager.get_cache_key(
                CACHE_KEYS['doctor_availability'], 
                doctor_id=doctor_id, 
                date=date
            )
            return CacheManager.get_api_cache().get(key)
        except Exception as e:
            logger.error(f"Failed to get cached doctor availability {doctor_id}-{date}: {e}")
            return None
    
    @staticmethod
    def invalidate_doctor_availability(doctor_id: int, date: str = None) -> bool:
        """Invalidate doctor availability cache"""
        try:
            if date:
                # Invalidate specific date
                key = CacheManager.get_cache_key(
                    CACHE_KEYS['doctor_availability'], 
                    doctor_id=doctor_id, 
                    date=date
                )
                CacheManager.get_api_cache().delete(key)
            else:
                # Invalidate all availability for doctor
                # This is a simplistic approach - in production, consider using cache tagging
                pass
            return True
        except Exception as e:
            logger.error(f"Failed to invalidate doctor availability cache: {e}")
            return False
    
    @staticmethod
    def cache_appointment_list(user_id: int, role: str, data: List[Dict[str, Any]]) -> bool:
        """Cache appointment list for user"""
        try:
            key = CacheManager.get_cache_key(
                CACHE_KEYS['appointment_list'], 
                user_id=user_id, 
                role=role
            )
            CacheManager.get_api_cache().set(key, data, CACHE_TIMEOUTS['appointment_list'])
            return True
        except Exception as e:
            logger.error(f"Failed to cache appointment list {user_id}-{role}: {e}")
            return False
    
    @staticmethod
    def get_appointment_list(user_id: int, role: str) -> Optional[List[Dict[str, Any]]]:
        """Get cached appointment list"""
        try:
            key = CacheManager.get_cache_key(
                CACHE_KEYS['appointment_list'], 
                user_id=user_id, 
                role=role
            )
            return CacheManager.get_api_cache().get(key)
        except Exception as e:
            logger.error(f"Failed to get cached appointment list {user_id}-{role}: {e}")
            return None
    
    @staticmethod
    def invalidate_appointment_caches(user_id: int = None, doctor_id: int = None, patient_id: int = None):
        """Invalidate appointment-related caches"""
        try:
            # This is a simplified implementation
            # In production, consider using cache tagging or more sophisticated invalidation
            if user_id:
                # Invalidate user's appointment list
                for role in ['doctor', 'patient', 'admin', 'employee']:
                    key = CacheManager.get_cache_key(
                        CACHE_KEYS['appointment_list'], 
                        user_id=user_id, 
                        role=role
                    )
                    CacheManager.get_api_cache().delete(key)
            
            # Additional invalidation logic for doctor availability, etc.
            return True
        except Exception as e:
            logger.error(f"Failed to invalidate appointment caches: {e}")
            return False
    
    @staticmethod
    def invalidate_all_user_caches(user_id: int, user_role: str = None):
        """Invalidate ALL caches for a specific user on logout"""
        try:
            # Clear user profile
            CacheManager.invalidate_user_profile(user_id)
            
            # Clear appointment caches for all roles
            CacheManager.invalidate_appointment_caches(user_id=user_id)
            
            # Clear role-specific caches
            if user_role == 'patient':
                # Clear patient medical records
                CacheManager.invalidate_medical_records(user_id)
                
                # Clear patient-specific medical data
                for cache_type in ['lab_results', 'prescriptions', 'billing_records']:
                    try:
                        key = f"{cache_type}_{user_id}"
                        CacheManager.get_api_cache().delete(key)
                    except:
                        pass
                        
            elif user_role == 'doctor':
                # Clear doctor-specific caches
                for cache_type in ['working_hours', 'break_times']:
                    try:
                        key = f"{cache_type}_{user_id}"
                        CacheManager.get_api_cache().delete(key)
                    except:
                        pass
                        
                # Clear doctor availability caches (simplified - clears recent dates)
                try:
                    from datetime import datetime, timedelta
                    today = datetime.now().date()
                    for i in range(30):  # Clear next 30 days
                        date = today + timedelta(days=i)
                        CacheManager.invalidate_doctor_availability(user_id, date.strftime('%Y-%m-%d'))
                except:
                    pass
            
            logger.info(f"All caches invalidated for user {user_id} (role: {user_role})")
            return True
            
        except Exception as e:
            logger.error(f"Failed to invalidate all user caches for {user_id}: {e}")
            return False
    
    @staticmethod
    def cache_medical_records(patient_id: int, data: Dict[str, Any]) -> bool:
        """Cache patient medical records"""
        try:
            key = CacheManager.get_cache_key(
                CACHE_KEYS['patient_medical_records'], 
                patient_id=patient_id
            )
            CacheManager.get_api_cache().set(key, data, CACHE_TIMEOUTS['patient_medical_records'])
            return True
        except Exception as e:
            logger.error(f"Failed to cache medical records {patient_id}: {e}")
            return False
    
    @staticmethod
    def get_medical_records(patient_id: int) -> Optional[Dict[str, Any]]:
        """Get cached medical records"""
        try:
            key = CacheManager.get_cache_key(
                CACHE_KEYS['patient_medical_records'], 
                patient_id=patient_id
            )
            return CacheManager.get_api_cache().get(key)
        except Exception as e:
            logger.error(f"Failed to get cached medical records {patient_id}: {e}")
            return None
    
    @staticmethod
    def invalidate_medical_records(patient_id: int) -> bool:
        """Invalidate medical records cache"""
        try:
            key = CacheManager.get_cache_key(
                CACHE_KEYS['patient_medical_records'], 
                patient_id=patient_id
            )
            CacheManager.get_api_cache().delete(key)
            return True
        except Exception as e:
            logger.error(f"Failed to invalidate medical records cache {patient_id}: {e}")
            return False


def cache_api_response(timeout: int = 300, cache_key_func=None):
    """
    Decorator to cache API responses
    
    Args:
        timeout: Cache timeout in seconds
        cache_key_func: Function to generate cache key
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Generate cache key
            if cache_key_func:
                cache_key = cache_key_func(*args, **kwargs)
            else:
                # Default cache key generation based on view and request params
                view_instance = args[0] if args else None
                request = args[1] if len(args) > 1 else None
                
                if hasattr(view_instance, '__class__') and hasattr(request, 'query_params'):
                    cache_key = f"{view_instance.__class__.__name__}.{func.__name__}:{hash(str(request.query_params))}"
                else:
                    cache_key = f"{func.__module__}.{func.__name__}:{hash(str(kwargs))}"
            
            # Try to get from cache
            cached_data = CacheManager.get_api_cache().get(cache_key)
            if cached_data is not None:
                from rest_framework.response import Response
                return Response(cached_data)
            
            # Execute function and cache the response data, not the Response object
            result = func(*args, **kwargs)
            
            # Only cache if result is a Response object with data
            if hasattr(result, 'data'):
                CacheManager.get_api_cache().set(cache_key, result.data, timeout)
            
            return result
        
        return wrapper
    return decorator


def cache_queryset_result(timeout: int = 300, key_template: str = None):
    """
    Decorator to cache database queryset results
    
    Args:
        timeout: Cache timeout in seconds
        key_template: Template for cache key generation
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Generate cache key
            if key_template:
                cache_key = key_template.format(*args, **kwargs)
            else:
                cache_key = f"queryset:{func.__module__}.{func.__name__}:{hash(str(args) + str(kwargs))}"
            
            # Try to get from cache
            cached_result = CacheManager.get_database_cache().get(cache_key)
            if cached_result is not None:
                return cached_result
            
            # Execute function and cache result
            result = func(*args, **kwargs)
            CacheManager.get_database_cache().set(cache_key, result, timeout)
            return result
        
        return wrapper
    return decorator


# Cache invalidation signals
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

@receiver(post_save, sender='users.User')
def invalidate_user_cache(sender, instance, **kwargs):
    """Invalidate user-related caches when user is updated"""
    CacheManager.invalidate_user_profile(instance.id)


@receiver(post_save, sender='users.Appointment')
def invalidate_appointment_cache(sender, instance, **kwargs):
    """Invalidate appointment-related caches when appointment is updated"""
    CacheManager.invalidate_appointment_caches(
        user_id=instance.patient.id if instance.patient else None,
        doctor_id=instance.doctor.id if instance.doctor else None,
        patient_id=instance.patient.id if instance.patient else None
    )


@receiver(post_save, sender='users.WorkingHours')
def invalidate_availability_cache(sender, instance, **kwargs):
    """Invalidate availability caches when working hours are updated"""
    if hasattr(instance, 'doctor'):
        CacheManager.invalidate_doctor_availability(instance.doctor.id)


@receiver([post_save, post_delete], sender='users.LabResult')
@receiver([post_save, post_delete], sender='users.Prescription')
@receiver([post_save, post_delete], sender='users.SurgicalHistory')
@receiver([post_save, post_delete], sender='users.ChronicCondition')
def invalidate_medical_records_cache(sender, instance, **kwargs):
    """Invalidate medical records cache when medical data is updated"""
    if hasattr(instance, 'patient'):
        CacheManager.invalidate_medical_records(instance.patient.id)