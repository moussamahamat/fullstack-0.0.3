import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react';
import { API_BASE_URL } from '../constants/index.js';

const PASSWORD_RESET_URL = `${API_BASE_URL}/api`;

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [backendErrors, setBackendErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [requestInProgress, setRequestInProgress] = useState(false);

  // Rate limiting
  const [attempts, setAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState(null);
  const MAX_ATTEMPTS = 3;
  const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

  useEffect(() => {
    // Check if user is locked out
    const storedLockout = localStorage.getItem('passwordResetLockout');
    const storedAttempts = localStorage.getItem('passwordResetAttempts');

    if (storedLockout) {
      const lockoutExpiry = new Date(storedLockout);
      if (new Date() < lockoutExpiry) {
        setIsLocked(true);
        setLockoutTime(lockoutExpiry);
        const timer = setTimeout(() => {
          setIsLocked(false);
          setLockoutTime(null);
          localStorage.removeItem('passwordResetLockout');
          localStorage.removeItem('passwordResetAttempts');
          setAttempts(0);
        }, lockoutExpiry - new Date());
        return () => clearTimeout(timer);
      } else {
        localStorage.removeItem('passwordResetLockout');
        localStorage.removeItem('passwordResetAttempts');
      }
    }

    if (storedAttempts) {
      setAttempts(parseInt(storedAttempts, 10));
    }
  }, []);

  const validateEmail = (email) => {
    const errors = {};
    
    if (!email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    } else if (email.length > 254) {
      errors.email = 'Email address is too long';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (isLocked || requestInProgress) return;

    setRequestInProgress(true);
    setBackendErrors({});
    
    // Validate input
    if (!validateEmail(email)) {
      setRequestInProgress(false);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${PASSWORD_RESET_URL}/auth/password-reset/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsEmailSent(true);
        // Reset attempts on success
        localStorage.removeItem('passwordResetAttempts');
        setAttempts(0);
      } else {
        // Handle failed attempt
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        localStorage.setItem('passwordResetAttempts', newAttempts.toString());

        if (newAttempts >= MAX_ATTEMPTS) {
          const lockoutExpiry = new Date(Date.now() + LOCKOUT_DURATION);
          setIsLocked(true);
          setLockoutTime(lockoutExpiry);
          localStorage.setItem('passwordResetLockout', lockoutExpiry.toISOString());
        }

        setBackendErrors(data || { email: 'Failed to send reset email' });
      }
    } catch (error) {
      console.error('Password reset request error:', error);
      setBackendErrors({ email: 'Network error. Please try again.' });
    } finally {
      setIsLoading(false);
      setRequestInProgress(false);
    }
  };

  const handleInputChange = (e) => {
    const { value } = e.target;
    setEmail(value);
    
    // Clear errors on input change
    if (validationErrors.email) {
      setValidationErrors({});
    }
    if (backendErrors.email) {
      setBackendErrors({});
    }
  };

  const formatTime = (time) => {
    const diff = time - new Date();
    const minutes = Math.floor(diff / 1000 / 60);
    const seconds = Math.floor((diff / 1000) % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (isEmailSent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="flex justify-center">
              <CheckCircle className="h-16 w-16 text-emerald-600" />
            </div>
            <h2 className="mt-6 text-3xl font-bold text-gray-900">
              Check Your Email
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              We've sent a password reset link to <strong>{email}</strong>
            </p>
          </div>

          <div className="bg-white shadow-lg rounded-2xl border border-gray-100 p-8">
            <div className="space-y-4 text-sm text-gray-600">
              <p>• Check your inbox and spam folder</p>
              <p>• The reset link will expire in 1 hour</p>
              <p>• If you don't receive the email, you can request another one</p>
            </div>

            <div className="mt-6 space-y-4">
              <button
                onClick={() => {
                  setIsEmailSent(false);
                  setEmail('');
                }}
                className="w-full bg-emerald-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-emerald-700 transition-colors duration-200"
              >
                Send Another Email
              </button>
              
              <Link
                to="/signin"
                className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-xl font-medium hover:bg-gray-200 transition-colors duration-200 flex items-center justify-center"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center">
            <Mail className="h-16 w-16 text-emerald-600" />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Forgot Password?
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Enter your email address and we'll send you a link to reset your password
          </p>
        </div>

        {/* Form */}
        <div className="bg-white shadow-lg rounded-2xl border border-gray-100 p-8">
          {/* Lockout Message */}
          {isLocked && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="flex items-start">
                <AlertTriangle className="h-5 w-5 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="text-sm font-medium text-red-800">Account Temporarily Locked</h3>
                  <p className="mt-1 text-sm text-red-700">
                    Too many failed attempts. Please try again in {formatTime(lockoutTime)}.
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={isLocked}
                  value={email}
                  onChange={handleInputChange}
                  className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition-all duration-200 text-gray-900 placeholder-gray-500 ${
                    validationErrors.email || backendErrors.email
                      ? 'border-red-300 bg-red-50'
                      : 'border-gray-300 bg-white hover:border-gray-400'
                  } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                  placeholder="Enter your email"
                  aria-describedby={validationErrors.email || backendErrors.email ? "email-error" : undefined}
                />
              </div>
              {(validationErrors.email || backendErrors.email) && (
                <p id="email-error" className="text-sm text-red-600 font-medium mt-1">
                  {validationErrors.email || backendErrors.email}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLocked || isLoading || requestInProgress}
              className="btn-emerald w-full"
            >
              {isLoading || requestInProgress ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2.5"></div>
                  Sending Reset Link...
                </div>
              ) : (
                'Send Reset Link'
              )}
            </button>

            {/* Back to Sign In */}
            <div className="text-center pt-2">
              <Link
                to="/signin"
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium transition-colors duration-200 flex items-center justify-center"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Sign In
              </Link>
            </div>
          </form>

          {/* Attempt Counter */}
          {attempts > 0 && !isLocked && (
            <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
              <p className="text-sm text-yellow-800 font-medium">
                Failed attempts: {attempts}/{MAX_ATTEMPTS}
              </p>
            </div>
          )}

          {/* Security Notice */}
          <div className="text-center pt-4">
            <p className="text-xs text-gray-500">
              This request is secured with enterprise-grade encryption
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;