'use client';

import { useState, useEffect, createContext, useContext, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiX, FiUpload, FiArrowLeft } from 'react-icons/fi';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const VENDOR_API_BASE = `${API_BASE_URL}/vendor`;

export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  image: string;
}

const initialProducts: Product[] = [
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

export interface ProductsPageProps {}

// Simple toast implementation for user-friendly non-blocking messages
type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: string;
  message: string;
  type?: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, timeoutMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {}
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: ToastType = 'info', timeoutMs = 4000) => {
    const id = String(Date.now()) + Math.random().toString(16).slice(2);
    const t: Toast = { id, message, type };
    setToasts((s) => [t, ...s]);
    setTimeout(() => {
      setToasts((s) => s.filter((x) => x.id !== id));
    }, timeoutMs);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed right-4 bottom-6 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`max-w-sm w-full px-4 py-2 rounded-md shadow-lg text-white text-sm ${
              t.type === 'success' ? 'bg-green-600' : t.type === 'error' ? 'bg-red-600' : 'bg-gray-800'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const ProductsPage: React.FC<ProductsPageProps> = () => {
  // Resolve user_id from sessionStorage (tagged user objects) - NO localStorage
  const resolveUserId = (): string => {
    console.log("🔑 [Products] Resolving user ID from sessionStorage...");
    
    try {
      if (typeof window === 'undefined') return '';
      
      // FIRST: Try to get userId from tagged user object (NEW PRIORITY)
      const tabId = sessionStorage.getItem('_agri_tab_id');
      if (tabId) {
        console.log("🔑 [Products] Found tabId:", tabId);
        const taggedUserKey = `user__${tabId}`;
        console.log("🔑 [Products] Checking for tagged user object:", taggedUserKey);
        const taggedUserStr = sessionStorage.getItem(taggedUserKey);
        if (taggedUserStr) {
          try {
            const userObj = JSON.parse(taggedUserStr);
            const userId = userObj?.id || userObj?.user_id;
            if (userId) {
              console.log(`🔑 [Products] ✅ RESOLVED from tagged user object [${taggedUserKey}]:`, userId);
              return userId;
            }
          } catch (e) {
            console.log(`🔑 [Products] Failed to parse ${taggedUserKey}:`, e);
          }
        }
      }
      
      // Try direct keys in sessionStorage only
      const directKeys = ['user_id', 'userId', 'vendor_id', 'vendorId'];
      console.log("🔑 [Products] Trying direct keys:", directKeys);
      for (const k of directKeys) {
        const v = sessionStorage.getItem(k);
        if (v) {
          console.log(`🔑 [Products] ✅ Found in sessionStorage[${k}]:`, v);
          return v;
        }
      }

      // Try user objects in sessionStorage only
      console.log("🔑 [Products] Trying user objects in sessionStorage...");
      const objectKeys = ['currentUser', 'user', 'loggedInUser', 'vendorInfo'];
      for (const ok of objectKeys) {
        const raw = sessionStorage.getItem(ok);
        if (raw) {
          try {
            const obj = JSON.parse(raw);
            const candidate = obj?.id || obj?.user_id || obj?.vendor_id || obj?.uid || obj._id;
            if (candidate && typeof candidate === 'string' && candidate.length > 0) {
              console.log(`🔑 [Products] ✅ RESOLVED from ${ok} object:`, candidate);
              return candidate;
            }
          } catch (e) {
            console.log(`🔑 [Products] Failed to parse ${ok}:`, e);
          }
        }
      }

      // Try JWT token in sessionStorage
      const tokenKeys = ['token', 'access_token', 'auth_token'];
      console.log("🔑 [Products] Trying JWT tokens in sessionStorage...");
      for (const key of tokenKeys) {
        const token = sessionStorage.getItem(key);
        if (token && token.includes('.')) {
          try {
            const parts = token.split('.');
            if (parts.length === 3) {
              const decoded = JSON.parse(atob(parts[1]));
              const userId = decoded.sub || decoded.user_id || decoded.id || decoded.uid;
              if (userId) {
                console.log(`🔑 [Products] ✅ RESOLVED from JWT token [${key}]:`, userId);
                return userId;
              }
            }
          } catch (e) {
            console.log(`🔑 [Products] Failed to decode JWT [${key}]:`, e);
          }
        }
      }

      // URL fallback
      console.log("🔑 [Products] Checking URL parameters...");
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('user_id') || url.searchParams.get('userId') || url.searchParams.get('vendor_id');
      if (qp) {
        console.log("🔑 [Products] ✅ RESOLVED from URL params:", qp);
        return qp;
      }

      console.log("🔑 [Products] ❌ FAILED - No user ID found anywhere!");
      return '';
    } catch (e) {
      console.error("🔑 [Products] ERROR during resolution:", e);
      return '';
    }
  };

  const USER_ID = resolveUserId();

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [loading, setLoading] = useState(true);

  // Fetch products from backend on mount
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      // Get auth token from sessionStorage
      const tabId = sessionStorage.getItem('_agri_tab_id');
      const token = tabId ? sessionStorage.getItem(`access_token__${tabId}`) : sessionStorage.getItem('access_token');
      
      console.log('🌾 [Products] Fetching products from:', `${VENDOR_API_BASE}/products?user_id=${USER_ID}`);
      console.log('🔑 [Products] Using token:', token ? '✓' : '✗');
      
      const response = await fetch(`${VENDOR_API_BASE}/products?user_id=${USER_ID}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch products: ${response.status} ${response.statusText}`);
      }
      const products = await response.json();
      console.log('✅ [Products] Fetched products:', products);
      setAllProducts(products);
      setFilteredProducts(products);
      setLoading(false);
    } catch (error) {
      console.error('❌ [Products] Error fetching products:', error);
      console.warn('⚠️ [Products] Using empty product list as fallback');
      // Fallback to empty array - user can add products
      setAllProducts([]);
      setFilteredProducts([]);
      setLoading(false);
    }
  };

  // Filter products based on search term and category
  useEffect(() => {
    let result = allProducts;
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(product => 
        product.name.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term)
      );
    }
    
    // Filter by category
    if (selectedCategory !== 'All Categories') {
      result = result.filter(product => product.category === selectedCategory);
    }
    
    setFilteredProducts(result);
  }, [searchTerm, selectedCategory, allProducts]);

  const handleAddProduct = async (productData: Omit<Product, 'id' | 'image'> & { id?: number; imageFile?: File }) => {
    try {
      // Get auth token from sessionStorage
      const tabId = sessionStorage.getItem('_agri_tab_id');
      const token = tabId ? sessionStorage.getItem(`access_token__${tabId}`) : sessionStorage.getItem('access_token');
      
      const formData = new FormData();
      formData.append('user_id', USER_ID);
      formData.append('name', productData.name);
      formData.append('category', productData.category);
      formData.append('price', productData.price.toString());
      formData.append('stock', productData.stock.toString());
      formData.append('description', productData.description || '');
      formData.append('is_available', String((productData as any).is_available ?? true));
      
      if (productData.imageFile) {
        formData.append('image', productData.imageFile);
      }

      console.log('📦 [Products] Submitting product:', Object.fromEntries(formData.entries()));
      console.log('🔑 [Products] Using token:', token ? '✓' : '✗');

      if (editingProduct && productData.id) {
        // Update existing product
        console.log('📝 [Products] Updating product:', `${VENDOR_API_BASE}/products/${productData.id}`);
        const response = await fetch(`${VENDOR_API_BASE}/products/${productData.id}`, {
          method: 'PUT',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
          body: formData
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: response.statusText }));
          throw new Error(errorData.detail || 'Failed to update product');
        }
        
        const result = await response.json();
        console.log('✅ [Products] Product updated:', result);
        await fetchProducts(); // Refresh products list
        setEditingProduct(null);
        showToast('Product updated successfully!', 'success');
      } else {
        // Add new product
        console.log('➕ [Products] Creating product:', `${VENDOR_API_BASE}/products`);
        const response = await fetch(`${VENDOR_API_BASE}/products`, {
          method: 'POST',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
          body: formData
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ detail: response.statusText }));
          throw new Error(errorData.detail || 'Failed to create product');
        }
        
        const result = await response.json();
        console.log('✅ [Products] Product created:', result);
        await fetchProducts(); // Refresh products list
        setEditingProduct(null);
        showToast('Product created successfully!', 'success');
      }
      
      setIsModalOpen(false);
    } catch (error) {
      console.error('❌ [Products] Error saving product:', error);
      showToast(`Failed to save product: ${error instanceof Error ? error.message : 'Unknown error'}. Please check console for details.`, 'error');
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (productId: number) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        // Get auth token from sessionStorage
        const tabId = sessionStorage.getItem('_agri_tab_id');
        const token = tabId ? sessionStorage.getItem(`access_token__${tabId}`) : sessionStorage.getItem('access_token');
        
        console.log('🗑️ [Products] Deleting product:', productId);
        console.log('🔑 [Products] Using token:', token ? '✓' : '✗');
        
        const response = await fetch(`${VENDOR_API_BASE}/products/${productId}?user_id=${USER_ID}`, {
          method: 'DELETE',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        
        if (!response.ok) {
          throw new Error('Failed to delete product');
        }
        
        await fetchProducts(); // Refresh products list
        if (editingProduct?.id === productId) {
          setEditingProduct(null);
        }
        showToast('Product deleted successfully', 'success');
      } catch (error) {
        console.error('❌ [Products] Error deleting product:', error);
        showToast('Failed to delete product. Please try again.', 'error');
      }
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleBulkUpload = async (files: FileList) => {
    try {
      // Get auth token from sessionStorage
      const tabId = sessionStorage.getItem('_agri_tab_id');
      const token = tabId ? sessionStorage.getItem(`access_token__${tabId}`) : sessionStorage.getItem('access_token');
      
      const formData = new FormData();
      formData.append('user_id', USER_ID);
      
      // Add all selected files
      Array.from(files).forEach((file) => {
        formData.append('files', file);
      });

      console.log('📤 [Products] Uploading bulk products:', files.length, 'files');
      console.log('🔑 [Products] Using token:', token ? '✓' : '✗');
      
      const response = await fetch(`${VENDOR_API_BASE}/products/bulk`, {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: formData
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || 'Failed to upload products');
      }
      
      const result = await response.json();
      console.log('✅ [Products] Bulk upload result:', result);
      await fetchProducts(); // Refresh products list
      showToast(`Successfully uploaded ${result.success_count || files.length} products!`, 'success');
      setIsBulkUploadOpen(false);
    } catch (error) {
      console.error('❌ [Products] Error uploading bulk products:', error);
      showToast(`Failed to upload products: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
    }
  };

  const [isLoading, setIsLoading] = useState(false); // Use loading state from fetchProducts

  const router = useRouter();
  const { showToast } = useContext(ToastContext);

  // Loading skeleton
  if (loading || isLoading) {
    return (
      <div className="space-y-6 p-4 sm:p-6 relative">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <button 
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4 sm:mb-0"
          >
            <FiArrowLeft className="mr-2" /> Back to Dashboard
          </button>
          <div className="h-10 w-36 bg-green-600 rounded-lg animate-pulse"></div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="h-48 bg-gray-200 animate-pulse"></div>
                <div className="p-4 space-y-4">
                  <div className="h-5 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                  <div className="flex justify-between items-center">
                    <div className="h-6 bg-gray-200 rounded w-16 animate-pulse"></div>
                    <div className="flex space-x-3">
                      <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <BulkUploadModal 
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onUpload={handleBulkUpload}
      />
      <AddProductModal 
        isOpen={isModalOpen} 
        onClose={handleModalClose}
        onAddProduct={handleAddProduct}
        productToEdit={editingProduct}
      />
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Products</h1>
        <div className="flex gap-3">
          <button
            onClick={() => setIsBulkUploadOpen(true)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FiUpload className="mr-2" />
            Bulk Products
          </button>
          <button
            onClick={() => {
              setEditingProduct(null);
              setIsModalOpen(true);
            }}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <FiPlus className="mr-2" />
            Add Product
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="text-gray-400" />
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                placeholder="Search products..."
              />
            </div>
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-green-500 focus:border-green-500 min-w-[160px]"
            >
              <option value="All Categories">All Categories</option>
              <option value="Seeds">Seeds</option>
              <option value="Fertilizers">Fertilizers</option>
              <option value="Pesticides">Pesticides</option>
              <option value="IoT Sensors">IoT Sensors</option>
              <option value="Drones">Drones</option>
              <option value="Harvesting Equipment">Harvesting Equipment</option>
              <option value="Irrigation Systems">Irrigation Systems</option>
              <option value="Planting Equipment">Planting Equipment</option>
              <option value="Farm Tools">Farm Tools</option>
              <option value="Livestock Equipment">Livestock Equipment</option>
            </select>
          </div>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="p-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 p-2">
              {filteredProducts.map((product: Product, index) => (
                <div 
                  key={`product-${product.id}-${index}`} 
                  className="group bg-white border border-gray-100 rounded-lg overflow-hidden hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 flex flex-col h-full w-full"
                >
                  <div className="h-40 bg-gray-50 flex items-center justify-center overflow-hidden">
                    {product.image ? (
                      <img 
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="text-gray-300">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="p-2 flex-1 flex flex-col">
                    <div className="flex justify-between items-start gap-1.5">
                      <h3 className="text-sm font-medium text-gray-900 truncate flex-1" title={product.name}>
                        {product.name}
                      </h3>
                      <span className="text-sm font-semibold text-green-600 whitespace-nowrap ml-1">
                        ₹{product.price.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mb-2">{product.category}</p>
                    <div className="mt-auto">
                      <div className="flex justify-between items-center mb-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          product.stock > 10 ? 'bg-green-100 text-green-800' : 
                          product.stock > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {product.stock} available
                        </span>
                        <div className="flex space-x-2">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditProduct(product);
                            }}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <FiEdit2 className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteProduct(product.id);
                            }}
                            className="text-red-600 hover:text-red-800 ml-4"
                          >
                            <FiTrash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-16 px-4">
            <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
              <FiSearch size={32} />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">No products found</h3>
            <p className="text-gray-500 max-w-md mx-auto">
              {searchTerm || selectedCategory !== 'All Categories' 
                ? 'Try adjusting your search or filter criteria'
                : 'Get started by adding a new product'}
            </p>
            {!searchTerm && selectedCategory === 'All Categories | అన్ని వర్గాలు' && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                <FiPlus className="mr-2" />
                Add your first product
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// This is the main page component that will be used for the /products route
export default function ProductsPageWrapper() {
  return (
    <ToastProvider>
      <ProductsPage />
    </ToastProvider>
  );
}

export interface ProductModalProps {
  id?: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  image?: string;
  is_available?: boolean;
}

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProduct: (product: Omit<ProductModalProps, 'id' | 'image'> & { id?: number; imageFile?: File }) => void;
  productToEdit?: ProductModalProps | null;
}

export function AddProductModal({ 
  isOpen, 
  onClose, 
  onAddProduct,
  productToEdit 
}: AddProductModalProps) {
  const [product, setProduct] = useState<Omit<ProductModalProps, 'id' | 'image'>>({
    name: '',
    category: '',
    price: 0,
    stock: 0,
    description: '',
    is_available: true
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Update form when productToEdit changes
  useEffect(() => {
    if (productToEdit) {
      const { id, image, ...productData } = productToEdit;
      setProduct(productData);
      setImageFile(null); // Reset image file when editing
    } else if (isOpen) {
      // Ensure form is reset when opening modal for creating a new product
      setProduct({
        name: '',
        category: '',
        price: 0,
        stock: 0,
        description: '',
        is_available: true
      });
      setImageFile(null);
    }
  }, [productToEdit, isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setProduct(prev => ({
        ...prev,
        [name]: checked
      }));
    } else {
      setProduct(prev => ({
        ...prev,
        [name]: name === 'price' || name === 'stock' ? Number(value) || 0 : value
      }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddProduct({
      ...product,
      price: Number(product.price),
      stock: Number(product.stock),
      ...(productToEdit?.id && { id: productToEdit.id }),
      ...(imageFile && { imageFile })
    });
  };

  const isEditMode = !!productToEdit;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md aspect-square flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">
            {isEditMode ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 p-1 -mr-2"
          >
            <FiX size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="space-y-4 overflow-y-auto pr-2 -mr-2">
          {isEditMode && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    Editing an existing product
                  </p>
                </div>
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
            <input
              type="text"
              name="name"
              value={product.name}
              onChange={handleInputChange}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
              <div className="relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">₹</span>
                </div>
                <input
                  type="number"
                  name="price"
                  value={product.price}
                  onChange={handleInputChange}
                  min="0"
                  step="1"
                  className="block w-full pl-7 pr-12 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  placeholder="0"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
              <input
                type="number"
                name="stock"
                value={product.stock}
                onChange={handleInputChange}
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              name="category"
              value={product.category}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              required
            >
              <option value="">Select a category</option>
              <option value="Seeds">Seeds</option>
              <option value="Fertilizers">Fertilizers</option>
              <option value="Pesticides">Pesticides</option>
              <option value="IoT Sensors">IoT Sensors</option>
              <option value="Drones">Drones</option>
              <option value="Harvesting Equipment">Harvesting Equipment</option>
              <option value="Irrigation Systems">Irrigation Systems</option>
              <option value="Planting Equipment">Planting Equipment</option>
              <option value="Farm Tools">Farm Tools</option>
              <option value="Livestock Equipment">Livestock Equipment</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              name="description"
              value={product.description}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            ></textarea>
          </div>
          <div>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                name="is_available"
                checked={product.is_available ?? true}
                onChange={handleInputChange}
                className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
              />
              <span className="text-sm font-medium text-gray-700">Product is available for sale</span>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Image</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg">
              <div className="space-y-1 text-center">
                <FiUpload className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600">
                  <label className="relative cursor-pointer bg-white rounded-md font-medium text-green-600 hover:text-green-500 focus-within:outline-none">
                    <span>Upload a file</span>
                    <input 
                      type="file" 
                      className="sr-only" 
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">
                  {imageFile ? imageFile.name : 'PNG, JPG, GIF up to 10MB'}
                </p>
              </div>
            </div>
          </div>
          </div>
          <div className="flex justify-end space-x-3 pt-4 mt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
            >
              {isEditMode ? 'Update' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (files: FileList) => void;
}

function BulkUploadModal({ isOpen, onClose, onUpload }: BulkUploadModalProps) {
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFiles(e.target.files);
    }
  };

  const handleChooseFiles = () => {
    fileInputRef.current?.click();
  };

  const handleUpload = () => {
    if (selectedFiles && selectedFiles.length > 0) {
      onUpload(selectedFiles);
      setSelectedFiles(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClose = () => {
    setSelectedFiles(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-8 w-full max-w-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">
            Upload multiple users using CSV or Excel files with member type classification
          </h2>
          <button 
            onClick={handleClose}
            className="text-gray-500 hover:text-gray-700 p-1"
          >
            <FiX size={24} />
          </button>
        </div>

        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center">
              <FiUpload className="text-green-600" size={32} />
            </div>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-800 mb-2">
            Upload User Data
          </h3>
          
          <p className="text-gray-600 mb-6">
            Select one or more CSV or Excel files to upload
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            onClick={handleChooseFiles}
            className="inline-flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            <FiUpload className="mr-2" />
            Choose Files
          </button>

          {selectedFiles && selectedFiles.length > 0 && (
            <div className="mt-6 text-left">
              <p className="text-sm font-medium text-gray-700 mb-2">
                Selected files ({selectedFiles.length}):
              </p>
              <ul className="space-y-1">
                {Array.from(selectedFiles).map((file, index) => (
                  <li key={index} className="text-sm text-gray-600 flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                    {file.name} ({(file.size / 1024).toFixed(2)} KB)
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-gray-500 mt-6">
            Supported formats: CSV and Excel files (.csv, .xlsx, .xls). Multiple files allowed for bulk processing.
          </p>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={handleClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={!selectedFiles || selectedFiles.length === 0}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            Upload Products
          </button>
        </div>
      </div>
    </div>
  );
}


