'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ProtectedRoute from '@/app/admin/components/ProtectedRoute';
import { FiHome, FiShoppingBag, FiUsers, FiTruck, FiCreditCard, FiBarChart2, FiBell, FiUser, FiInbox, FiCalendar } from 'react-icons/fi';

// Import all dashboard components
import Dashboard from './dashboard';
import Products from './Products';
import Customers from './customers';
import Orders from './orders';
import Payments from './payments';
import PerformanceAnalysis from './performanceanalysis';
import Requests from './requests';
import Schedules from './schedules';

type ActiveView = 'dashboard' | 'products' | 'customers' | 'orders' | 'payments' | 'performance' | 'requests' | 'schedules';

export default function DashboardPage() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3); // Example count

  const handleNavigation = (view: ActiveView) => {
    setActiveView(view);
    // Close all dropdowns when navigating
    setShowNotifications(false);
    setShowProfileMenu(false);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.notification-dropdown') && !target.closest('.notification-button')) {
        setShowNotifications(false);
      }
      if (!target.closest('.profile-dropdown') && !target.closest('.profile-button')) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Mock notifications data
  const notifications = [
    { id: 1, text: 'New order #1234 has been placed', time: '2 min ago', read: false },
    { id: 2, text: 'Payment received from John Doe', time: '1 hour ago', read: false },
    { id: 3, text: 'Your product has been approved', time: '5 hours ago', read: true },
  ];

  // Render the active component based on the current view
  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard />;
      case 'products':
        return <Products />;
      case 'customers':
        return <Customers />;
      case 'orders':
        return <Orders />;
      case 'payments':
        return <Payments />;
      case 'performance':
        return <PerformanceAnalysis />;
      case 'requests':
        return <Requests />;
      case 'schedules':
        return <Schedules />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <ProtectedRoute requiredRole="vendor">
      <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md">
        <div className="p-4 border-b">
          <div className="flex items-center">
            <img 
              src="/title logo.jpg" 
              alt="Agrihub Logo" 
              className="w-8 h-8 mr-2 rounded-md"
            />
            <h1 className="text-xl font-semibold">Agrihub</h1>
          </div>
          {/* <div className="text-blue-600 text-sm ml-10">అగ్రిహబ్</div> */}
        </div>
        <nav className="mt-4">
          {[
            { id: 'dashboard', label: 'Dashboard', telugu: 'డాష్‌బోర్డ్', icon: <FiHome className="w-5 h-5" /> },
            { id: 'products', label: 'Products', telugu: 'ఉత్పత్తులు', icon: <FiShoppingBag className="w-5 h-5" /> },
            { id: 'requests', label: 'Requests', telugu: 'అభ్యర్థనలు', icon: <FiInbox className="w-5 h-5" /> },
            { id: 'schedules', label: 'Schedules', telugu: 'షెడ్యూల్స్', icon: <FiCalendar className="w-5 h-5" /> },
            { id: 'payments', label: 'Payments', telugu: 'చెల్లింపులు', icon: <FiCreditCard className="w-5 h-5" /> },
            { id: 'orders', label: 'Orders Tracking', telugu: 'ఆర్డర్ల ట్రాకింగ్', icon: <FiTruck className="w-5 h-5" /> },
            { id: 'customers', label: 'Customers', telugu: 'కస్టమర్లు', icon: <FiUsers className="w-5 h-5" /> },
            { id: 'performance', label: 'Performance', telugu: 'పనితీరు', icon: <FiBarChart2 className="w-5 h-5" /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavigation(item.id as ActiveView)}
              className={`flex items-center w-full px-4 py-3 text-left ${
                activeView === item.id
                  ? 'bg-green-50 text-green-600 border-r-4 border-green-600'
                  : 'text-black hover:bg-gray-100 hover:text-green-600'
              }`}
            >
              <span className="mr-3">{item.icon}</span>
              <span className="flex flex-col">
                <span>{item.label}</span>
                <span className="text-blue-600 text-xs">{item.telugu}</span>
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm z-10">
          <div className="flex items-center justify-between p-4">
            {/* Remove top bar navigation names for dashboard, products, requests, payments, orders, customers, performance */}
            {/* If you have a top bar nav like: */}
            {/* <nav className="top-bar"> ... <span>Dashboard</span> ... </nav> */}
            {/* Remove or comment out those <span>...</span> elements, but do not touch sidebar code. */}
            
            <div className="flex items-center ml-auto space-x-4">
              {/* Notifications */}
              <div className="relative">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowNotifications(!showNotifications);
                    setShowProfileMenu(false);
                    // Mark notifications as read when opening
                    if (!showNotifications) {
                      setUnreadCount(0);
                    }
                  }}
                  className="notification-button p-2 rounded-full hover:bg-gray-100 text-gray-600 hover:text-green-600 relative"
                >
                  <FiBell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                  )}
                </button>
                
                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="notification-dropdown absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg z-20 border border-gray-200">
                    <div className="p-3 border-b border-gray-100">
                      <div className="flex justify-between items-center">
                        <h3 className="font-medium text-gray-900">Notifications</h3>
                        <button 
                          className="text-sm text-green-600 hover:text-green-800"
                          onClick={() => setUnreadCount(0)}
                        >
                          Mark all as read
                        </button>
                      </div>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.map((notification) => (
                        <div 
                          key={notification.id}
                          className={`px-4 py-3 hover:bg-gray-50 border-b border-gray-100 ${
                            !notification.read ? 'bg-blue-50' : ''
                          }`}
                        >
                          <p className="text-sm">{notification.text}</p>
                          <p className="text-xs text-gray-500 mt-1">{notification.time}</p>
                        </div>
                      ))}
                    </div>
                    <div className="p-3 border-t border-gray-100 text-center">
                      <a href="#" className="text-sm font-medium text-green-600 hover:text-green-800">
                        View all notifications
                      </a>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Profile */}
              <div className="relative">
                <div 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowProfileMenu(!showProfileMenu);
                    setShowNotifications(false);
                  }}
                  className="profile-button w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 cursor-pointer hover:bg-green-200"
                >
                  <FiUser className="w-4 h-4" />
                </div>
                
                {/* Profile Dropdown */}
                {showProfileMenu && (
                  <div className="profile-dropdown absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border border-gray-200">
                    <div className="py-1">
                      <a
                        href="#"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        Your Profile
                      </a>
                      <a
                        href="#"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        Settings
                      </a>
                      <a
                        href="/admin"
                        className="block px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                      >
                        Sign out
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
          {renderActiveView()}
        </main>
      </div>
    </div>
    </ProtectedRoute>
  );
}