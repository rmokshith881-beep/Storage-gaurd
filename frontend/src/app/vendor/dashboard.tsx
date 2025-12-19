'use client';

import { FiHome, FiShoppingBag, FiUsers, FiDollarSign, FiMenu, FiBell, FiSearch, FiChevronDown, FiPackage, FiTruck, FiCreditCard, FiBarChart2 } from 'react-icons/fi';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Products from './Products';


const recentOrders = [
  { id: '#1', customer: 'John Doe', date: '2023-05-15', amount: '₹9,600.00', status: 'Completed' },
  { id: '#2', customer: 'Jane Smith', date: '2023-05-14', amount: '₹7,160.00', status: 'Processing' },
  { id: '#3', customer: 'Robert Johnson', date: '2023-05-14', amount: '₹12,540.00', status: 'Completed' },
  { id: '#4', customer: 'Emily Davis', date: '2023-05-13', amount: '₹16,800.00', status: 'Pending' },
  { id: '#5', customer: 'Michael Brown', date: '2023-05-12', amount: '₹5,280.00', status: 'Completed' },
];

// Calculate total revenue from recent orders
const totalRevenue = recentOrders.reduce((sum, order) => {
  const amount = parseFloat(order.amount.replace(/[^0-9.-]+/g, ''));
  return sum + amount;
}, 0);

const stats = [
  { name: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, change: '+8% from last month' },
  { name: 'New Customers', value: '56', change: '+3 from last week' },
  { name: 'Active Products', value: '89', change: '+5 from last month' },
  { name: 'Total Orders', value: '1,234', change: '+12% from last month' },
];

// Mock notification data
const notifications = [
  { id: 1, text: 'New order #1234 has been placed', time: '2 min ago', read: false },
  { id: 2, text: 'Payment received from John Doe', time: '1 hour ago', read: false },
  { id: 3, text: 'Your product has been approved', time: '5 hours ago', read: true },
  { id: 4, text: 'New review received', time: '1 day ago', read: true },
];

type ActiveView = 'dashboard' | 'products' | 'customers' | 'orders' | 'payments' | 'performance';

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showRevenue, setShowRevenue] = useState(true);
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [unreadCount, setUnreadCount] = useState(
    notifications.filter(n => !n.read).length
  );
  
  const handleNavigation = (view: ActiveView) => {
    setActiveView(view);
    setCurrentPage(1); // Reset pagination when changing views
    setShowNotifications(false);
    setShowProfileMenu(false);
  };
  
  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowNotifications(false);
      setShowProfileMenu(false);
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  const toggleRevenue = (e: React.MouseEvent, statName: string) => {
    if (statName === 'Total Revenue') {
      e.stopPropagation();
      setShowRevenue(!showRevenue);
    }
  };
  
  const itemsPerPage = 5;
  const totalItems = 24; // Total number of items (you can replace this with your actual data length)
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
    setShowProfileMenu(false);
    
    // Mark notifications as read when opening the dropdown
    if (!showNotifications) {
      setUnreadCount(0);
    }
  };

  const toggleProfileMenu = () => {
    setShowProfileMenu(!showProfileMenu);
    setShowNotifications(false);
  };

  // Close dropdowns when clicking outside
  const closeAllDropdowns = () => {
    setShowNotifications(false);
    setShowProfileMenu(false);
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // Here you would typically fetch data for the new page
      // For now, we'll just update the current page
    }
  };

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = startPage + maxVisiblePages - 1;

    if (endPage > totalPages) {
      endPage = totalPages;
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    // Add first page
    if (startPage > 1) {
      pages.push(1);
      if (startPage > 2) {
        pages.push('...');
      }
    }

    // Add middle pages
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    // Add last page
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push('...');
      }
      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <div className="flex h-screen bg-gray-50" onClick={closeAllDropdowns}>
      {/* Click outside overlay */}
      {(showNotifications || showProfileMenu) && (
        <div className="fixed inset-0 z-10" onClick={closeAllDropdowns}></div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {activeView === 'dashboard' ? (
          <div className="flex-1 overflow-y-auto p-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard Overview</h1>
            {/* Dashboard content */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {stats.map((stat, index) => (
                <div 
                  key={index} 
                  className="bg-white p-6 rounded-xl shadow-sm cursor-pointer transition-all duration-200 hover:shadow-md"
                  onClick={(e) => toggleRevenue(e, stat.name)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">{stat.name}</p>
                      <p className="mt-1 text-2xl font-semibold text-gray-900">
                        {stat.name === 'Total Revenue' && !showRevenue ? '*****' : stat.value}
                      </p>
                      <p className="mt-1 text-xs text-green-600">
                        {stat.name === 'Total Revenue' && !showRevenue ? 'Click to show' : stat.change}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Recent Orders */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
              <div className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Orders</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gradient-to-r from-green-600 to-green-500">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Order ID</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Customer</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Date</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {recentOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-green-50 transition-colors duration-150">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{order.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.customer}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.date}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.amount}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              order.status === 'Completed' ? 'bg-green-100 text-green-800' :
                              order.status === 'Processing' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6">
            {activeView === 'products' && <Products />}
            {activeView === 'customers' && <div>Customers Content</div>}
            {activeView === 'orders' && <div>Orders Content</div>}
            {activeView === 'payments' && <div>Payments Content</div>}
            {activeView === 'performance' && <div>Performance Content</div>}
          </div>
        )}
      </div>
    </div>
  );
}

// Removed NavItem related code as it's no longer used