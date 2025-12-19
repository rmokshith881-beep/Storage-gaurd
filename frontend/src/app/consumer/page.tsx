"use client";

import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Search, Minus, Trash2, X } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: string;
  farmer_name?: string;
}

interface CartItem extends Product {
  cartQuantity: number;
}

export default function ConsumerMarketplace() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState<boolean>(false);

  // Mock products for demo
  const mockProducts: Product[] = [
    {
      id: 'tomatoes-1',
      name: 'Fresh Organic Tomatoes',
      price: 45,
      image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&h=400&fit=crop',
      quantity: '1kg available',
      farmer_name: 'Ravi Kumar Farms'
    },
    {
      id: 'spinach-1', 
      name: 'Fresh Green Spinach',
      price: 25,
      image: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&h=400&fit=crop',
      quantity: '500g available',
      farmer_name: 'Green Valley Farm'
    },
    {
      id: 'carrots-1',
      name: 'Organic Carrots',
      price: 40,
      image: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&h=400&fit=crop',
      quantity: '750g available',
      farmer_name: 'Organic Roots Co.'
    },
    {
      id: 'rice-1',
      name: 'Premium Basmati Rice',
      price: 450,
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop',
      quantity: '5kg available',
      farmer_name: 'Punjab Grain Mills'
    }
  ];

  // Fetch products from API
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError('');
      
      try {
        const response = await fetch('http://localhost:8000/consumer-marketplace/products');
        if (!response.ok) {
          throw new Error('Failed to fetch products from API');
        }
        
        const apiProducts = await response.json();
        
        const transformedProducts = apiProducts.map((apiProduct: any) => ({
          id: apiProduct.id,
          name: apiProduct.title || `${apiProduct.crop_type} - ${apiProduct.variety || 'Premium'}`,
          price: Math.round(apiProduct.price_per_kg),
          image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&h=400&fit=crop',
          quantity: `${apiProduct.available_quantity_kg}kg available`,
          farmer_name: apiProduct.farmer_name
        }));
        
        setProducts(transformedProducts);
      } catch (err) {
        setError('Using demo products - API unavailable');
        setProducts(mockProducts);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existingItem = prev.find(item => item.id === product.id);
      if (existingItem) {
        return prev.map(item => 
          item.id === product.id 
            ? { ...item, cartQuantity: item.cartQuantity + 1 }
            : item
        );
      } else {
        return [...prev, { ...product, cartQuantity: 1 }];
      }
    });
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    setCart(prev => {
      if (quantity <= 0) {
        return prev.filter(item => item.id !== productId);
      }
      return prev.map(item =>
        item.id === productId
          ? { ...item, cartQuantity: quantity }
          : item
      );
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const getTotalItems = () => {
    return cart.reduce((sum, item) => sum + item.cartQuantity, 0);
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.cartQuantity), 0);
  };

  const getCartQuantity = (productId: string) => {
    const item = cart.find(item => item.id === productId);
    return item ? item.cartQuantity : 0;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-900">🌱 AgriHub Consumer</h1>
            </div>

            <div className="flex-1 max-w-md mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search fresh produce..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowCart(true)}
                className="relative p-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg"
              >
                <ShoppingCart className="w-6 h-6" />
                {getTotalItems() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-green-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-semibold">
                    {getTotalItems()}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
            ⚠️ {error}
          </div>
        )}

        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Fresh from Farm to Your Table
          </h2>
          <p className="text-lg text-gray-600">
            Direct farmer-to-consumer marketplace for fresh, organic produce
          </p>
        </div>

        {/* Products Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-gray-900">Available Products</h3>
            {getTotalItems() > 0 && (
              <div className="text-right">
                <p className="text-sm text-gray-600">Cart Total</p>
                <p className="text-lg font-bold text-green-600">₹{getTotalPrice()}</p>
              </div>
            )}
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center py-16">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading fresh products...</p>
              </div>
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => {
                const cartQty = getCartQuantity(product.id);
                return (
                  <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">
                    <div className="aspect-square mb-4 bg-gray-100 rounded-lg overflow-hidden">
                      <img 
                        src={product.image} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                        {product.name}
                      </h4>
                      <p className="text-xs text-gray-500 mb-1">{product.farmer_name}</p>
                      <p className="text-sm text-gray-600 mb-3">{product.quantity}</p>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-gray-900">₹{product.price}</span>
                        
                        {cartQty > 0 ? (
                          <div className="flex items-center gap-1 bg-green-500 text-white px-2 py-1 rounded-lg">
                            <button 
                              onClick={() => updateCartQuantity(product.id, cartQty - 1)}
                              className="hover:bg-green-600 p-1 rounded"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-medium min-w-[20px] text-center text-sm">{cartQty}</span>
                            <button 
                              onClick={() => updateCartQuantity(product.id, cartQty + 1)}
                              className="hover:bg-green-600 p-1 rounded"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button 
                            onClick={() => addToCart(product)}
                            className="bg-white border-2 border-green-500 text-green-500 px-4 py-2 rounded-lg font-medium hover:bg-green-500 hover:text-white transition-colors text-sm"
                          >
                            ADD
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-lg text-gray-600 mb-2">No products available at the moment</p>
              <p className="text-gray-500">Check back soon for fresh arrivals!</p>
            </div>
          )}
        </section>
      </main>

      {/* Cart Sidebar */}
      {showCart && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowCart(false)}></div>
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white z-50 shadow-xl">
            <div className="flex flex-col h-full">
              {/* Cart Header */}
              <div className="p-4 border-b flex items-center justify-between">
                <h2 className="text-lg font-semibold">Cart ({getTotalItems()} items)</h2>
                <button 
                  onClick={() => setShowCart(false)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cart Items */}
              <div className="flex-1 overflow-y-auto p-4">
                {cart.length === 0 ? (
                  <div className="text-center py-8">
                    <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">Your cart is empty</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div key={item.id} className="flex gap-3 bg-gray-50 p-3 rounded-lg">
                        <img 
                          src={item.image} 
                          alt={item.name}
                          className="w-16 h-16 object-cover rounded-md"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{item.name}</h4>
                          <p className="text-xs text-gray-500">{item.farmer_name}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="font-semibold">₹{item.price * item.cartQuantity}</span>
                            <div className="flex items-center gap-1">
                              <button 
                                onClick={() => updateCartQuantity(item.id, item.cartQuantity - 1)}
                                className="w-6 h-6 border border-gray-300 rounded flex items-center justify-center hover:bg-gray-100"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-sm">{item.cartQuantity}</span>
                              <button 
                                onClick={() => updateCartQuantity(item.id, item.cartQuantity + 1)}
                                className="w-6 h-6 border border-gray-300 rounded flex items-center justify-center hover:bg-gray-100"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <button 
                                onClick={() => removeFromCart(item.id)}
                                className="w-6 h-6 text-red-500 hover:bg-red-50 rounded flex items-center justify-center ml-1"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cart Footer */}
              {cart.length > 0 && (
                <div className="p-4 border-t">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-lg font-semibold">Total</span>
                    <span className="text-lg font-bold text-green-600">₹{getTotalPrice()}</span>
                  </div>
                  <button className="w-full bg-green-500 text-white py-3 rounded-lg font-medium hover:bg-green-600 transition-colors">
                    Proceed to Checkout
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}