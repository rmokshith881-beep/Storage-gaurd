'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated, hasRequiredRole, getUserRole, getRoleBasedRedirect, type UserRole } from '@/lib/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole: UserRole;
  fallback?: React.ReactNode;
}

export default function ProtectedRoute({ children, requiredRole, fallback }: ProtectedRouteProps) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log('🔐 ProtectedRoute: Checking authorization for role:', requiredRole);
    
    // Check for valid navigation token (set when using proper navigation)
    const navigationToken = sessionStorage.getItem('navigation_allowed');
    const lastNavigationTime = sessionStorage.getItem('navigation_time');
    const currentTime = Date.now();
    
    // Token is valid for 5 seconds after navigation
    const isValidNavigation = navigationToken === 'true' && 
                             lastNavigationTime && 
                             (currentTime - parseInt(lastNavigationTime)) < 5000;
    
    console.log('🔍 Navigation token check:', {
      hasToken: !!navigationToken,
      tokenValue: navigationToken,
      lastNavigationTime,
      currentTime,
      timeDiff: lastNavigationTime ? currentTime - parseInt(lastNavigationTime) : 'N/A',
      isValidNavigation,
      referrer: document.referrer,
      currentURL: window.location.href
    });
    
    // Check authentication first - if user is properly authenticated, allow access even without navigation token
    // This allows for page refreshes and bookmarks for logged-in users
    const isUserAuthenticated = isAuthenticated();
    const userRole = getUserRole();
    const hasValidRole = hasRequiredRole(requiredRole);
    
    console.log('🔐 Authentication status:', {
      isUserAuthenticated,
      userRole,
      hasValidRole,
      requiredRole
    });
    
    // If user is authenticated and has the right role, allow access (even on refresh)
    if (isUserAuthenticated && hasValidRole) {
      console.log('✅ User is authenticated and has valid role - allowing access');
      setIsAuthorized(true);
      setIsLoading(false);
      return;
    }
    
    // STRICT MODE: Block access without valid navigation token AND authentication
    // This prevents typing URLs, bookmarks, etc. for non-authenticated users
    if (!isValidNavigation && !isUserAuthenticated) {
      console.log('❌ No valid navigation token and not authenticated - blocking access');
      
      // Clear the invalid token if it exists
      sessionStorage.removeItem('navigation_allowed');
      sessionStorage.removeItem('navigation_time');
      
      alert(
        '⛔ Direct Access Not Allowed\n\n' +
        'You cannot access this page by typing the URL directly.\n\n' +
        'Please use the login page and navigate through the proper buttons.\n\n' +
        'Redirecting you to the login page...'
      );
      
      router.push('/admin');
      return;
    }
    
    // Clear the navigation token after successful check
    if (isValidNavigation) {
      console.log('✅ Valid navigation token found - clearing it');
      sessionStorage.removeItem('navigation_allowed');
      sessionStorage.removeItem('navigation_time');
    }
    
    // If we reach here, user has navigation token but might not be authenticated properly
    // Perform final authentication and authorization checks
    if (!isUserAuthenticated) {
      console.log('❌ Not authenticated - redirecting to login');
      
      // Show alert
      alert(
        '🔒 Authentication Required\n\n' +
        'You need to login to access this page.\n\n' +
        'Please login with your credentials.'
      );
      
      router.push('/admin');
      return;
    }

    if (!hasValidRole) {
      console.log(`❌ Unauthorized access attempt:`, {
        userRole,
        requiredRole,
        path: window.location.pathname
      });
      
      // Show alert
      alert(
        '⛔ Access Denied\n\n' +
        `You don't have permission to access this page.\n\n` +
        `Your role: ${userRole}\n` +
        `Required role: ${requiredRole}\n\n` +
        `Redirecting you to your dashboard...`
      );
      
      // Redirect to appropriate dashboard based on user role
      if (userRole) {
        const redirect = getRoleBasedRedirect(userRole);
        router.push(redirect);
      } else {
        router.push('/admin');
      }
      return;
    }

    // User is authorized
    console.log('✅ Access granted for role:', requiredRole);
    setIsAuthorized(true);
    setIsLoading(false);
  }, [requiredRole, router]);

  // Show loading state
  if (isLoading) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50">
          <div className="text-center bg-white p-8 rounded-lg shadow-xl">
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="absolute inset-0 border-4 border-green-200 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-green-600 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Verifying Access</h2>
            <p className="text-gray-600">Please wait while we verify your credentials...</p>
            <div className="mt-4 flex justify-center space-x-1">
              <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        </div>
      )
    );
  }

  // Show children only if authorized
  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}
