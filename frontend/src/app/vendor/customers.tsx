'use client';

import { useState, useEffect } from 'react';
import { FiSearch, FiMail, FiPhone, FiEye, FiDownload, FiX } from 'react-icons/fi';

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  location: string;
  totalOrders: number;
  totalSpent: number;
  joinDate: string;
  orders?: Order[];
}

interface Order {
  id: string;
  date: string;
  products: OrderProduct[];
  total: number;
  status: string;
}

interface OrderProduct {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  image: string;
}

const initialCustomers: Customer[] = [
  {
    id: 1,
    name: 'John Smith',
    email: 'john@example.com',
    phone: '(555) 123-4567',
    location: 'New York, USA',
    totalOrders: 12,
    totalSpent: 2450.75,
    joinDate: '2023-05-15',
    orders: [
      {
        id: 'ORD-001',
        date: '2023-10-20',
        status: 'Delivered',
        total: 450.50,
        products: [
          { id: 1, name: 'Soil Moisture Sensor', category: 'IoT Sensors', price: 89.99, quantity: 5, image: '/sensor.jpg' }
        ]
      },
      {
        id: 'ORD-002',
        date: '2023-09-15',
        status: 'Delivered',
        total: 2000.25,
        products: [
          { id: 2, name: 'Agricultural Drone X200', category: 'Drones', price: 2499.99, quantity: 1, image: '/drone.jpg' }
        ]
      }
    ]
  },
  {
    id: 2,
    name: 'Sarah Johnson',
    email: 'sarah@example.com',
    phone: '(555) 987-6543',
    location: 'Los Angeles, USA',
    totalOrders: 5,
    totalSpent: 1200.50,
    joinDate: '2023-06-22',
    orders: [
      {
        id: 'ORD-003',
        date: '2023-10-18',
        status: 'Processing',
        total: 1200.50,
        products: [
          { id: 4, name: 'Weather Station Pro', category: 'IoT Sensors', price: 349.99, quantity: 2, image: '/weather-station.jpg' },
          { id: 1, name: 'Soil Moisture Sensor', category: 'IoT Sensors', price: 89.99, quantity: 5, image: '/sensor.jpg' }
        ]
      }
    ]
  },
  {
    id: 3,
    name: 'Michael Brown',
    email: 'michael@example.com',
    phone: '(555) 456-7890',
    location: 'Chicago, USA',
    totalOrders: 8,
    totalSpent: 3250.25,
    joinDate: '2023-04-10',
    orders: [
      {
        id: 'ORD-004',
        date: '2023-10-10',
        status: 'Delivered',
        total: 3250.25,
        products: [
          { id: 3, name: 'Automatic Harvester', category: 'Harvesting Equipment', price: 12500.00, quantity: 1, image: '/harvester.jpg' }
        ]
      }
    ]
  },
  {
    id: 4,
    name: 'Emily Davis',
    email: 'emily@example.com',
    phone: '(555) 789-0123',
    location: 'Houston, USA',
    totalOrders: 15,
    totalSpent: 4100.00,
    joinDate: '2023-03-05',
    orders: [
      {
        id: 'ORD-005',
        date: '2023-10-25',
        status: 'Delivered',
        total: 4100.00,
        products: [
          { id: 2, name: 'Agricultural Drone X200', category: 'Drones', price: 2499.99, quantity: 1, image: '/drone.jpg' },
          { id: 4, name: 'Weather Station Pro', category: 'IoT Sensors', price: 349.99, quantity: 3, image: '/weather-station.jpg' }
        ]
      }
    ]
  },
  {
    id: 5,
    name: 'Robert Wilson',
    email: 'robert@example.com',
    phone: '(555) 234-5678',
    location: 'Phoenix, USA',
    totalOrders: 3,
    totalSpent: 875.30,
    joinDate: '2023-07-18',
    orders: [
      {
        id: 'ORD-006',
        date: '2023-10-05',
        status: 'Delivered',
        total: 875.30,
        products: [
          { id: 1, name: 'Soil Moisture Sensor', category: 'IoT Sensors', price: 89.99, quantity: 10, image: '/sensor.jpg' }
        ]
      }
    ]
  }
];

export default function CustomersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState(initialCustomers);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredCustomers(initialCustomers);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = initialCustomers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        customer.phone.includes(term) ||
        customer.location.toLowerCase().includes(term)
    );
    setFilteredCustomers(filtered);
  }, [searchTerm]);

  const handleViewOrders = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowOrdersModal(true);
  };

  const handleViewInvoice = (customer: Customer, order: Order) => {
    setSelectedCustomer(customer);
    setSelectedOrder(order);
    setShowInvoiceModal(true);
  };

  const handleDownloadInvoice = (customer: Customer, order: Order) => {
    // Create a simple text invoice
    const invoiceText = `
INVOICE
========================================
Order ID: ${order.id}
Date: ${new Date(order.date).toLocaleDateString()}

Customer Information:
Name: ${customer.name}
Email: ${customer.email}
Phone: ${customer.phone}
Location: ${customer.location}

Products:
${order.products.map(p => `- ${p.name} (x${p.quantity}) - ₹${(p.price * p.quantity).toFixed(2)}`).join('\n')}

Total Amount: ₹${order.total.toFixed(2)}
Status: ${order.status}
========================================
    `;

    // Create a blob and download
    const blob = new Blob([invoiceText], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${order.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between py-2">
        <div className="flex items-center h-12">
          <h1 className="text-2xl font-bold text-gray-800">Customers</h1>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
        <div className="mb-6">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiSearch className="text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
              placeholder="Search customers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gradient-to-r from-green-600 to-green-500">
              <tr>
                <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                  Name
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                  Contact
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                  Location
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                  Orders
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                  Total Spent
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                  Join Date
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredCustomers.map((customer) => (
                <tr key={customer.id} className="hover:bg-green-50 transition-colors duration-150">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-11 w-11 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white font-bold shadow-md">
                        {customer.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-gray-900">{customer.name}</div>
                        <div className="text-xs text-gray-500">{customer.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <a href={`mailto:${customer.email}`} className="text-blue-600 hover:text-blue-800 transition-colors p-1 hover:bg-blue-50 rounded">
                        <FiMail className="h-5 w-5" />
                      </a>
                      <a href={`tel:${customer.phone}`} className="text-green-600 hover:text-green-800 transition-colors p-1 hover:bg-green-50 rounded">
                        <FiPhone className="h-5 w-5" />
                      </a>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {customer.location}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleViewOrders(customer)}
                      className="px-3 py-1.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 hover:bg-green-200 cursor-pointer transition-all duration-150 hover:shadow-md"
                    >
                      {customer.totalOrders} {customer.totalOrders === 1 ? 'order' : 'orders'}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ₹{customer.totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {new Date(customer.joinDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Orders Modal */}
      {showOrdersModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Orders for {selectedCustomer.name}</h2>
                <button 
                  onClick={() => setShowOrdersModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <FiX className="h-6 w-6" />
                </button>
              </div>
              
              {selectedCustomer.orders && selectedCustomer.orders.length > 0 ? (
                <div className="space-y-4">
                  {selectedCustomer.orders.map((order) => (
                    <div key={order.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-semibold text-lg">{order.id}</h3>
                          <p className="text-sm text-gray-500">
                            {new Date(order.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            order.status === 'Delivered' ? 'bg-green-100 text-green-800' :
                            order.status === 'Processing' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {order.status}
                          </span>
                          <button
                            onClick={() => handleViewInvoice(selectedCustomer, order)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Invoice"
                          >
                            <FiEye className="h-5 w-5" />
                          </button>
                          <button
                            onClick={() => handleDownloadInvoice(selectedCustomer, order)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Download Invoice"
                          >
                            <FiDownload className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-gray-700">Products:</h4>
                        {order.products.map((product) => (
                          <div key={product.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                            <div className="flex items-center space-x-3">
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden">
                                {product.image ? (
                                  <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-gray-400 text-xs">No img</span>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{product.name}</p>
                                <p className="text-xs text-gray-500">{product.category}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">₹{(product.price * product.quantity).toFixed(2)}</p>
                              <p className="text-xs text-gray-500">Qty: {product.quantity} × ₹{product.price.toFixed(2)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between items-center">
                        <span className="font-semibold text-gray-700">Total:</span>
                        <span className="text-xl font-bold text-green-600">₹{order.total.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No orders found for this customer.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {showInvoiceModal && selectedCustomer && selectedOrder && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Invoice</h2>
                <button 
                  onClick={() => setShowInvoiceModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <FiX className="h-6 w-6" />
                </button>
              </div>
              
              <div className="border-2 border-gray-200 rounded-lg p-6">
                {/* Invoice Header */}
                <div className="border-b-2 border-gray-200 pb-4 mb-4">
                  <h1 className="text-3xl font-bold text-gray-800">INVOICE</h1>
                  <p className="text-sm text-gray-500 mt-1">Order ID: {selectedOrder.id}</p>
                  <p className="text-sm text-gray-500">
                    Date: {new Date(selectedOrder.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>

                {/* Customer Information */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-700 mb-2">Customer Information:</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="font-medium">{selectedCustomer.name}</p>
                    <p className="text-sm text-gray-600">{selectedCustomer.email}</p>
                    <p className="text-sm text-gray-600">{selectedCustomer.phone}</p>
                    <p className="text-sm text-gray-600">{selectedCustomer.location}</p>
                  </div>
                </div>

                {/* Products Table */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-700 mb-2">Products:</h3>
                  <table className="w-full border border-gray-200 rounded-lg overflow-hidden">
                    <thead className="bg-gradient-to-r from-green-600 to-green-500">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-white">Product</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-white">Price</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-white">Qty</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-white">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {selectedOrder.products.map((product) => (
                        <tr key={product.id} className="hover:bg-green-50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-medium text-sm text-gray-900">{product.name}</p>
                            <p className="text-xs text-gray-500">{product.category}</p>
                          </td>
                          <td className="px-4 py-3 text-right text-sm text-gray-700">₹{product.price.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right text-sm text-gray-700">{product.quantity}</td>
                          <td className="px-4 py-3 text-right text-sm font-semibold text-gray-900">₹{(product.price * product.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Total */}
                <div className="border-t-2 border-gray-200 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-gray-700">Total Amount:</span>
                    <span className="text-2xl font-bold text-green-600">₹{selectedOrder.total.toFixed(2)}</span>
                  </div>
                  <div className="mt-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      selectedOrder.status === 'Delivered' ? 'bg-green-100 text-green-800' :
                      selectedOrder.status === 'Processing' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      Status: {selectedOrder.status}
                    </span>
                  </div>
                </div>

                {/* Download Button */}
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => handleDownloadInvoice(selectedCustomer, selectedOrder)}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <FiDownload className="mr-2" />
                    Download Invoice
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
