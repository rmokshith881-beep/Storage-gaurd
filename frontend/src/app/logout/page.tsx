'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clearAllAuth, isAuthenticated } from '@/lib/auth';
import { CheckCircle, XCircle } from 'lucide-react';

export default function LogoutPage() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(true);
  const [logoutStatus, setLogoutStatus] = useState<'processing' | 'success' | 'error'>('processing');

  useEffect(() => {
    const performLogout = async () => {
      try {
        // Check if user is actually logged in
        if (!isAuthenticated()) {
          // User is not logged in, redirect to login
          router.push('/admin');
          return;
        }

        // Clear all authentication data
        clearAllAuth();

        // Set logout as successful since client-side auth is cleared
        setLogoutStatus('success');

        // Optional: Call logout API endpoint (for server-side cleanup)
        try {
          await fetch('/api/logout', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          });
        } catch (error) {
          // API call failure doesn't affect logout success
          console.warn('Logout API call failed, but client-side logout succeeded:', error);
        }

        // Wait a moment to show success message
        setTimeout(() => {
          setIsLoggingOut(false);
          // Redirect to login page after a short delay
          setTimeout(() => {
            router.push('/admin');
          }, 1500);
        }, 1000);

      } catch (error) {
        console.error('Logout error:', error);
        setLogoutStatus('error');
        setIsLoggingOut(false);
        
        // Even on error, redirect to login after delay
        setTimeout(() => {
          router.push('/admin');
        }, 2000);
      }
    };

    performLogout();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-lg shadow-xl p-8 text-center">
          {/* Icon */}
          <div className="mb-6 flex justify-center">
            {logoutStatus === 'processing' && (
              <div className="relative w-20 h-20">
                <div className="absolute inset-0 border-4 border-green-200 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-green-600 rounded-full border-t-transparent animate-spin"></div>
              </div>
            )}
            {logoutStatus === 'success' && (
              <CheckCircle className="w-20 h-20 text-green-600 mx-auto" />
            )}
            {logoutStatus === 'error' && (
              <XCircle className="w-20 h-20 text-red-600 mx-auto" />
            )}
          </div>

          {/* Message */}
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {logoutStatus === 'processing' && 'Logging Out...'}
            {logoutStatus === 'success' && 'Logged Out Successfully'}
            {logoutStatus === 'error' && 'Logout Error'}
          </h2>

          <p className="text-gray-600 mb-6">
            {logoutStatus === 'processing' && 'Please wait while we securely log you out...'}
            {logoutStatus === 'success' && 'You have been successfully logged out. Redirecting to login page...'}
            {logoutStatus === 'error' && 'An error occurred during logout. Redirecting to login page...'}
          </p>

          {/* Progress indicator */}
          {isLoggingOut && (
            <div className="flex justify-center space-x-1">
              <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          )}

          {/* Action button */}
          {!isLoggingOut && (
            <button
              onClick={() => router.push('/admin')}
              className="mt-4 px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
            >
              Go to Login Page
            </button>
          )}
        </div>

        {/* Footer message */}
        <p className="text-center text-sm text-gray-500 mt-4">
          Thank you for using AgriHub
        </p>
      </div>
    </div>
  );
}

