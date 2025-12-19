'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// Import the initial products and types from Products.tsx
import { Product } from './Products';

interface OrderProduct extends Omit<Product, 'stock'> {
  quantity: number;
}

interface Order {
  id: string;
  customer: string;
  date: string;
  amount: string;
  status: string;
  products?: OrderProduct[];
}

const trackingSteps = [
  { id: 'pending', name: 'Order Placed', description: 'We have received your order' }, 
  { id: 'processing', name: 'Processing', description: 'Your order is being prepared' }, 
  { id: 'shipped', name: 'Shipped', description: 'Your order is on the way' }, 
  { id: 'completed', name: 'Delivered', description: 'Your order has been delivered' }, 
];

const getStatusIndex = (status: string) => {
  switch (status.toLowerCase()) {
    case 'pending': return 0;
    case 'processing': return 1;
    case 'shipped': return 2;
    case 'completed': return 3;
    default: return -1;
  }
};

// TrackingModal component moved outside to avoid re-creation on render
function TrackingModal({ 
  selectedOrder, 
  onClose 
}: { 
  selectedOrder: Order | null; 
  onClose: () => void;
}) {
  if (!selectedOrder) return null;
  
  const currentStatusIndex = getStatusIndex(selectedOrder.status.toLowerCase());

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-800">Order Tracking</h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="space-y-6">
            {trackingSteps.map((step, index) => {
              const isCompleted = index <= currentStatusIndex;
              const isCurrent = index === currentStatusIndex;
              
              return (
                <div key={step.id} className="flex items-start">
                  <div className="flex flex-col items-center mr-4">
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isCompleted ? 'bg-green-100' : 'bg-gray-100'}`}>
                        {isCompleted ? (
                          <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <span className={`w-3 h-3 rounded-full ${isCurrent ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                        )}
                      </div>
                      {index < trackingSteps.length - 1 && (
                        <div className={`h-12 w-0.5 mx-auto ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                      )}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-sm font-medium ${isCompleted ? 'text-green-600' : 'text-gray-700'}`}>
                      {step.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {step.description}
                    </p>
                    {isCurrent && (
                      <p className="text-xs text-green-600 mt-1">
                        Current Status
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="mt-8 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ProductsModal component moved outside to avoid re-creation on render
function ProductsModal({ 
  selectedOrder, 
  onClose 
}: { 
  selectedOrder: Order | null; 
  onClose: () => void;
}) {
  if (!selectedOrder) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-800">Order #{selectedOrder.id} - Products</h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl font-light"
            >
              ×
            </button>
          </div>
          
          <div className="mb-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Customer</span>
              <span className="text-sm text-gray-900">{selectedOrder.customer}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-500">Order Date</span>
              <span className="text-sm text-gray-900">{selectedOrder.date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-500">Order Total</span>
              <span className="text-sm font-medium text-gray-900">{selectedOrder.amount}</span>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Products ({selectedOrder.products?.length || 0})</h3>
            <div className="space-y-4">
              {selectedOrder.products?.map((product) => (
                <div key={product.id} className="flex items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                  <div className="w-16 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://via.placeholder.com/80';
                      }}
                    />
                  </div>
                  <div className="ml-4 flex-1">
                    <h4 className="text-sm font-medium text-gray-900">{product.name}</h4>
                    <p className="text-sm text-gray-500">Qty: {product.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">₹{product.price.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-gray-500">Total: ₹{(product.price * product.quantity).toLocaleString('en-IN')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [isProductsModalOpen, setIsProductsModalOpen] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    selectedDate: ''
  });
  
  const itemsPerPage = 10;
  
 // Sample product data that matches the structure from Products.tsx
  const sampleProducts: Product[] = [
    {
      id: 1,
      name: 'Soil Moisture Sensor',
      category: 'IoT Sensors',
      price: 89.99,
      stock: 45,
      description: 'High-precision soil moisture sensor for agricultural applications',
      image: '/sensor.jpg'
    },
    {
      id: 2,
      name: 'Agricultural Drone X200',
      category: 'Drones',
      price: 2499.99,
      stock: 8,
      description: 'Advanced agricultural drone for crop monitoring and analysis',
      image: '/drone.jpg'
    },
    {
      id: 3,
      name: 'Automatic Harvester',
      category: 'Harvesting Equipment',
      price: 12500.00,
      stock: 3,
      description: 'Fully automatic harvesting machine for various crops',
      image: '/harvester.jpg'
    },
    {
      id: 4,
      name: 'Weather Station Pro',
      category: 'IoT Sensors',
      price: 349.99,
      stock: 15,
      description: 'Professional weather monitoring station with wireless connectivity',
      image: '/weather-station.jpg'
    }
  ];

  // Sample orders with products
  const allOrders = [
    { 
      id: '#1', 
      customer: 'John Doe', 
      date: '2023-05-15', 
      amount: '₹89.99', 
      status: 'Completed',
      products: [
        { ...sampleProducts[0], quantity: 1 }
      ]
    },
    { 
      id: '#2', 
      customer: 'Jane Smith', 
      date: '2023-05-14', 
      amount: '₹2,499.99', 
      status: 'Processing',
      products: [
        { ...sampleProducts[1], quantity: 1 }
      ]
    },
    { 
      id: '#3', 
      customer: 'Robert Johnson', 
      date: '2023-05-14', 
      amount: '₹12,500.00', 
      status: 'Completed',
      products: [
        { ...sampleProducts[2], quantity: 1 }
      ]
    },
    { 
      id: '#4', 
      customer: 'Emily Davis', 
      date: '2023-05-13', 
      amount: '₹349.99', 
      status: 'Pending',
      products: [
        { ...sampleProducts[3], quantity: 1 }
      ]
    },
    { 
      id: '#5', 
      customer: 'Michael Brown', 
      date: '2023-05-12', 
      amount: '₹179.98', 
      status: 'Completed',
      products: [
        { ...sampleProducts[0], quantity: 2 } // 2x Soil Moisture Sensor
      ]
    },
    { 
      id: '#6', 
      customer: 'Sarah Wilson', 
      date: '2023-05-12', 
      amount: '₹4,999.98', 
      status: 'Shipped',
      products: [
        { ...sampleProducts[1], quantity: 2 } // 2x Agricultural Drone X200
      ]
    },
    { 
      id: '#7', 
      customer: 'David Taylor', 
      date: '2023-05-11', 
      amount: '₹689.99', 
      status: 'Completed',
      products: [
        { ...sampleProducts[0], quantity: 2 }, // 2x Soil Moisture Sensor
        { ...sampleProducts[3], quantity: 1 }  // 1x Weather Station Pro
      ]
    },
    { 
      id: '#8', 
      customer: 'Lisa Anderson', 
      date: '2023-05-10', 
      amount: '₹12,849.99', 
      status: 'Pending',
      products: [
        { ...sampleProducts[2], quantity: 1 }, // 1x Automatic Harvester
        { ...sampleProducts[0], quantity: 3 }  // 3x Soil Moisture Sensor
      ]
    },
    { 
      id: '#9', 
      customer: 'James Wilson', 
      date: '2023-05-10', 
      amount: '₹1,049.97', 
      status: 'Shipped',
      products: [
        { ...sampleProducts[3], quantity: 3 } // 3x Weather Station Pro
      ]
    },
    { 
      id: '#10', 
      customer: 'Emma Davis', 
      date: '2023-05-09', 
      amount: '₹25,000.00', 
      status: 'Completed',
      products: [
        { ...sampleProducts[2], quantity: 2 } // 2x Automatic Harvester
      ]
    }, 
  ];

  // Filter orders based on active filters
  const filteredOrders = allOrders.filter(order => {
    // Filter by status
    if (filters.status !== 'all' && order.status !== filters.status) {
      return false;
    }
    
    // Filter by selected date
    if (filters.selectedDate) {
      const selectedDate = new Date(filters.selectedDate).toDateString();
      const orderDate = new Date(order.date).toDateString();
      return selectedDate === orderDate;
    }
    
    return true;
  });

  // Calculate pagination based on filtered results
  const totalItems = filteredOrders.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  
  // Get current orders for the current page
  const currentOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Handle filter changes
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, status: e.target.value }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters(prev => ({ ...prev, selectedDate: e.target.value }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({
      status: 'all',
      selectedDate: ''
    });
    setCurrentPage(1);
  };
  
  // Check if any filters are active
  const hasActiveFilters = filters.status !== 'all' || filters.selectedDate;

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // In a real app, you would fetch data for the new page here
    }
  };

  const getStatusBadge = (order: Order) => {
    const statusClasses: { [key: string]: string } = {
      'Completed': 'bg-green-100 text-green-800',
      'Processing': 'bg-yellow-100 text-yellow-800',
      'Pending': 'bg-blue-100 text-blue-800',
      'Shipped': 'bg-purple-100 text-purple-800'
    };
    
    return (
      <button 
        onClick={(e) => {
          e.stopPropagation();
          setSelectedOrder(order);
          setIsTrackingModalOpen(true);
        }}
        className={`px-2 py-1 text-xs font-medium rounded-full cursor-pointer hover:opacity-80 transition-opacity ${statusClasses[order.status] || 'bg-gray-100 text-gray-800'}`}
      >
        {order.status}
      </button>
    );
  };
  
  const handleViewProducts = (order: Order) => {
    setSelectedOrder(order);
    setIsProductsModalOpen(true);
  };

  return (
    <div className="p-6 relative">
      {isTrackingModalOpen && (
        <TrackingModal 
          selectedOrder={selectedOrder} 
          onClose={() => setIsTrackingModalOpen(false)} 
        />
      )}
      {isProductsModalOpen && (
        <ProductsModal 
          selectedOrder={selectedOrder} 
          onClose={() => setIsProductsModalOpen(false)} 
        />
      )}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">Orders</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <select 
              value={filters.status}
              onChange={handleStatusChange}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="all">All Status</option>
              <option value="Completed">Completed</option>
              <option value="Processing">Processing</option>
              <option value="Pending">Pending</option>
              <option value="Shipped">Shipped</option>
            </select>
          </div>
          
          <div className="relative">
            <input
              type="date"
              value={filters.selectedDate}
              onChange={handleDateChange}
              max={new Date().toISOString().split('T')[0]}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Select date"
            />
          </div>
          
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gradient-to-r from-green-600 to-green-500">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Order ID</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-white uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {currentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-green-50 transition-colors duration-150">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{order.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.customer}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.amount}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(order)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                    <button 
                      onClick={() => handleViewProducts(order)}
                      className="text-green-600 hover:text-green-800 hover:underline font-medium transition-colors"
                    >
                      View Products
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="bg-white px-6 py-3 flex items-center justify-between border-t border-gray-200">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">
                {totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}
              </span> to {' '}
              <span className="font-medium">
                {Math.min(currentPage * itemsPerPage, totalItems)}
              </span>{' '}
              of <span className="font-medium">{totalItems}</span> {totalItems === 1 ? 'result' : 'results'}
              {hasActiveFilters && (
                <span className="ml-2 text-sm text-gray-500">
                  (filtered from {allOrders.length} total)
                </span>
              )}
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                >
                  <span className="sr-only">Previous</span>
                  &larr;
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                      currentPage === page
                        ? 'z-10 bg-green-50 border-green-500 text-green-600'
                        : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                >
                  <span className="sr-only">Next</span>
                  &rarr;
                </button>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

