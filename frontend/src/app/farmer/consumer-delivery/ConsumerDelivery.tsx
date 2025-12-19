'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, ArrowRight, Truck, MapPin, Clock, DollarSign, ShoppingBag, Navigation, Thermometer, Users, BarChart3, Shield, AlertTriangle, Package, Globe, Zap, Phone, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import AgentVideoSection from "../AgentVideoSection";
import ProductCatalog from "../processinghub/ProductCatalog";
import ShoppingCartComponent from "../processinghub/ShoppingCart";
import { useShoppingCart } from "../marketconnect/ShoppingCartContext";

interface DeliveryMode {
  id: string;
  name: string;
  nameTeugu: string;
  icon?: React.ReactNode;
  description: string;
  price: string;
  discount: string;
  features: string[];
}

interface FleetVehicle {
  vehicle: string;
  status: string;
  location: string;
  temperature: string;
  capacity: string;
  driver: string;
  phone: string;
}

interface DeliveryAnalytics {
  metric: string;
  metricTelugu: string;
  value: number;
  target: number;
  trend: string;
}

interface RouteOptimization {
  zone: string;
  routes: number;
  avgTime: string;
  fuelSaved: string;
  deliveries: number;
}

interface CustomerCommunication {
  stage: string;
  method: string;
  timing: string;
  status: string;
}

interface PartnerNetwork {
  partner: string;
  type: string;
  coverage: string;
  rating: number;
  orders: number;
}

interface LiveOrder {
  id: string;
  customer: string;
  location: string;
  status: string;
  progress: number;
  eta: string;
}

interface PricingBreakdown {
  farmerPrice: number;
  processing: number;
  packaging: number;
  delivery: number;
  platform: number;
  total: number;
}

interface ConsumerDeliveryProps {
  onRouteOptimizationClick?: () => void;
  onFleetManagementClick?: () => void;
  onOrderTrackingClick?: () => void;
  onDeliveryAnalyticsClick?: () => void;
}

const ConsumerDelivery: React.FC<ConsumerDeliveryProps> = ({
  onRouteOptimizationClick,
  onFleetManagementClick,
  onOrderTrackingClick,
  onDeliveryAnalyticsClick
}) => {
  const router = useRouter();
  const [selectedDelivery, setSelectedDelivery] = useState("subscription");
  const [activeTab, setActiveTab] = useState("delivery");
  const [selectedModule, setSelectedModule] = useState<string>("order");

  // Safely use the shopping cart hook with error boundary
  let shoppingCartHook;
  try {
    shoppingCartHook = useShoppingCart();
  } catch (error) {
    console.error("ShoppingCart context error:", error);
    // Provide fallback values
    shoppingCartHook = {
      cartItems: [],
      cartItemsMap: {},
      addToCart: () => { },
      updateQuantity: () => { },
      removeFromCart: () => { },
      clearCart: () => { },
      getTotalItems: () => 0,
      getTotalAmount: () => 0
    };
  }

  const { cartItems, cartItemsMap, addToCart, updateQuantity, removeFromCart, clearCart, getTotalItems } = shoppingCartHook;

  // Helper function to get the appropriate icon component based on delivery mode ID
  const getIconForMode = (modeId: string) => {
    switch (modeId) {
      case 'subscription':
        return <Package className="w-6 h-6" />;
      case 'direct':
        return <Zap className="w-6 h-6" />;
      case 'bulk':
        return <Truck className="w-6 h-6" />;
      case 'cold-chain':
        return <Thermometer className="w-6 h-6" />;
      default:
        return <Package className="w-6 h-6" />;
    }
  };

  // Empty defaults - data will be fetched from backend
  const emptyDeliveryModes: DeliveryMode[] = [];
  const emptyFleetManagement: FleetVehicle[] = [];
  const emptyDeliveryAnalytics: DeliveryAnalytics[] = [];
  const emptyRouteOptimization: RouteOptimization[] = [];
  const emptyCustomerCommunication: CustomerCommunication[] = [];
  const emptyPartnerNetwork: any[] = [];
  const emptyLiveOrders: any[] = [];
  const emptyPricingBreakdown = {
    farmerPrice: 0,
    processing: 0,
    packaging: 0,
    delivery: 0,
    platform: 0,
    total: 0
  };

  // Stateful versions initialized with empty values
  const [deliveryModesState, setDeliveryModesState] = useState<DeliveryMode[]>(emptyDeliveryModes);
  const [fleetManagementState, setFleetManagementState] = useState<FleetVehicle[]>(emptyFleetManagement);
  const [deliveryAnalyticsState, setDeliveryAnalyticsState] = useState<DeliveryAnalytics[]>(emptyDeliveryAnalytics);
  const [routeOptimizationState, setRouteOptimizationState] = useState<RouteOptimization[]>(emptyRouteOptimization);
  const [customerCommunicationState, setCustomerCommunicationState] = useState<CustomerCommunication[]>(emptyCustomerCommunication);
  const [partnerNetworkState, setPartnerNetworkState] = useState<PartnerNetwork[]>(emptyPartnerNetwork);
  const [liveOrdersState, setLiveOrdersState] = useState<LiveOrder[]>(emptyLiveOrders);
  const [pricingBreakdownState, setPricingBreakdownState] = useState<PricingBreakdown>(emptyPricingBreakdown);

  useEffect(() => {
    let mounted = true;

    async function tryFetch(url: string): Promise<any | null> {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        return data;
      } catch (e) {
        console.warn(`Failed to fetch ${url}:`, e);
        return null;
      }
    }

    (async () => {
      // Base URL for the backend API
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ||'http://localhost:8000';  // Update this if your backend is on a different host

      // Delivery modes
      const modes = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/delivery/modes`);
      if (mounted && Array.isArray(modes) && modes.length > 0) {
        // Transform the data to include the proper icons
        const modesWithIcons = modes.map(mode => ({
          ...mode,
          icon: getIconForMode(mode.id) // This uses the existing icons from the frontend
        }));
        setDeliveryModesState(modesWithIcons);
      }

      // Fleet management
      const fleet = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/fleet/vehicles`);
      if (mounted && Array.isArray(fleet) && fleet.length > 0) setFleetManagementState(fleet);

      // Analytics
      const analytics = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/delivery/performance`);
      if (mounted && Array.isArray(analytics) && analytics.length > 0) setDeliveryAnalyticsState(analytics);

      // Route optimization
      const routes = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/routes/optimization`);
      if (mounted && Array.isArray(routes) && routes.length > 0) setRouteOptimizationState(routes);

      // Communication stages
      const comms = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/delivery/communication`);
      if (mounted && Array.isArray(comms) && comms.length > 0) setCustomerCommunicationState(comms);

      // Delivery partners
      const partners = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/partners`);
      if (mounted && Array.isArray(partners) && partners.length > 0) setPartnerNetworkState(partners);

      // Active orders
      const orders = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/orders/active`);
      if (mounted && Array.isArray(orders) && orders.length > 0) {
        // Transform the orders data to match the frontend structure
        const transformedOrders = orders.map(order => ({
          id: order.id,
          customer: order.customer,
          location: order.address.split(',')[0], // Take first part of address as location
          status: order.status,
          progress: order.progress,
          eta: order.estimatedDelivery
        }));
        setLiveOrdersState(transformedOrders);
      }

      // Pricing breakdown
      const pricing = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/pricing/breakdown`);
      if (mounted && pricing && typeof pricing === 'object' && Object.keys(pricing).length > 0) setPricingBreakdownState(pricing);
    })();

    return () => { mounted = false; };
  }, []);

  // States are now managed through the useState hooks above
  // No need for additional static data as it's all fetched from the backend

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">


      <div className="ml-0 lg:ml-0">{/* Content area with sidebar spacing */}
        {/* Header
        <header className="bg-white shadow-sm border-b p-4">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <Button onClick={() => router.push('/packaging-branding')} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Packaging
              </Button>
              <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
                🚛 Consumer Delivery | వినియోగదారు డెలివరీ
              </h1>
            </div>
            <div className="flex gap-2">
              <div className="flex gap-2">
                <Button 
                  variant={activeTab === "products" ? "default" : "outline"}
                  onClick={() => setActiveTab("products")}
                  className="flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Fresh Market ({getTotalItems()})
                </Button>
                <Button 
                  variant={activeTab === "cart" ? "default" : "outline"}
                  onClick={() => setActiveTab("cart")}
                >
                  Cart ({getTotalItems()})
                </Button>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => router.push('/consumer-feedback')} className="agri-button-primary flex items-center gap-2">
                  Next: Feedback <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </header> */}

        {/* Hero Section */}
        <div className="relative h-48 sm:h-56 lg:h-64 overflow-hidden">
          <img
            src="/delivery-truck.jpg"
            alt="Farmer-to-consumer delivery truck"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
            <div className="text-center text-white">
              <h2 className="text-4xl font-bold mb-2">Fresh Farm-to-Door Delivery</h2>
              <p className="text-xl">Direct connection between farmers and consumers</p>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Main Content */}
          <div className="grid grid-cols-8 gap-6">
            <div className="col-span-9 space-y-6">
              {activeTab === "delivery" && (
                <>
                  {/* Delivery Management Navigation */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    
                    <Card
                      className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "fleet" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                      onClick={() => {
                        setSelectedModule("fleet");
                        if (onFleetManagementClick) {
                          onFleetManagementClick();
                        } else {
                          router.push("/consumer-delivery/FleetManagement");
                        }
                      }}
                    >
                      <CardContent className="p-6 text-center">
                        <div className="text-4xl mb-3">🚛</div>
                        <h3 className="font-semibold text-lg mb-1">Fleet Management</h3>
                        <p className="text-primary font-medium text-sm mb-2">ఫ్లీట్ మేనేజ్‌మెంట్</p>
                        <p className="text-xs text-muted-foreground">Vehicle tracking & maintenance</p>
                        <Button size="sm" className="w-full mt-3 agri-button-primary">
                          Open Module
                        </Button>
                      </CardContent>
                    </Card>

                    <Card
                      className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "route" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                      onClick={() => {
                        setSelectedModule("route");
                        if (onRouteOptimizationClick) {
                          onRouteOptimizationClick();
                        } else {
                          router.push("/consumer-delivery/RouteOptimization");
                        }
                      }}
                    >
                      <CardContent className="p-6 text-center">
                        <div className="text-4xl mb-3">🗺️</div>
                        <h3 className="font-semibold text-lg mb-1">Route Planning</h3>
                        <p className="text-primary font-medium text-sm mb-2">రూట్ ప్లానింగ్</p>
                        <p className="text-xs text-muted-foreground">AI-powered delivery optimization</p>
                        <Button size="sm" className="w-full mt-3 agri-button-primary">
                          Open Module
                        </Button>
                      </CardContent>
                    </Card>

                    <Card
                      className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "order" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                      onClick={() => {
                        setSelectedModule("order");
                        if (onOrderTrackingClick) {
                          onOrderTrackingClick();
                        } else {
                          router.push("/consumer-delivery/OrderTracking");
                        }
                      }}
                    >
                      <CardContent className="p-6 text-center">
                        <div className="text-4xl mb-3">📦</div>
                        <h3 className="font-semibold text-lg mb-1">Order Tracking</h3>
                        <p className="text-primary font-medium text-sm mb-2">ఆర్డర్ ట్రాకింగ్</p>
                        <p className="text-xs text-muted-foreground">Real-time GPS tracking</p>
                        <Button size="sm" className="w-full mt-3 agri-button-primary">
                          Open Module
                        </Button>
                      </CardContent>
                    </Card>

                    <Card
                      className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "analytics" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                      onClick={() => {
                        setSelectedModule("analytics");
                        if (onDeliveryAnalyticsClick) {
                          onDeliveryAnalyticsClick();
                        } else {
                          router.push("/consumer-delivery/DeliveryAnalytics");
                        }
                      }}
                    >
                      <CardContent className="p-6 text-center">
                        <div className="text-4xl mb-3">📊</div>
                        <h3 className="font-semibold text-lg mb-1">Delivery Analytics</h3>
                        <p className="text-primary font-medium text-sm mb-2">డెలివరీ అనలిటిక్స్</p>
                        <p className="text-xs text-muted-foreground">Performance & cost analytics</p>
                        <Button size="sm" className="w-full mt-3 agri-button-primary">
                          Open Module
                        </Button>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Delivery Modes */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Truck className="w-5 h-5" />
                        Select Delivery Mode | డెలివరీ మోడ్ ఎంచుకోండి
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {deliveryModesState.map((mode) => (
                          <Card
                            key={mode.id}
                            className={`cursor-pointer transition-all hover:shadow-lg ${selectedDelivery === mode.id ? 'ring-2 ring-primary border-primary' : ''
                              }`}
                            onClick={() => setSelectedDelivery(mode.id)}
                          >
                            <CardContent className="p-4 text-center">
                              <div className="text-primary mb-3 flex justify-center">{mode.icon ? mode.icon : <Package className="w-6 h-6" />}</div>
                              <h3 className="font-semibold text-lg">{mode.name}</h3>
                              <p className="text-primary font-medium text-sm">{mode.nameTeugu}</p>
                              <p className="text-muted-foreground text-xs mb-3">{mode.description}</p>
                              <div className="space-y-2">
                                <Badge variant="outline" className="text-base">{mode.price}</Badge>
                                <Badge variant="default" className="block bg-green-500">{mode.discount}</Badge>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Live GPS Tracking */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <MapPin className="w-5 h-5" />
                        Live Order Tracking | లైవ్ ఆర్డర్ ట్రాకింగ్
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {liveOrdersState.map((order) => (
                          <Card key={order.id} className="border-l-4 border-l-primary">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <h3 className="font-semibold text-lg">{order.id}</h3>
                                  <p className="text-muted-foreground">{order.customer} • {order.location}</p>
                                </div>
                                <div className="text-right">
                                  <Badge
                                    variant={order.status === 'Delivered' ? 'default' : 'secondary'}
                                    className={order.status === 'In Transit' ? 'bg-yellow-500' : ''}
                                  >
                                    {order.status}
                                  </Badge>
                                  <p className="text-sm text-muted-foreground mt-1">ETA: {order.eta}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <Progress value={order.progress} className="flex-1" />
                                <span className="text-sm font-medium">{order.progress}%</span>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Transparent Pricing */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <DollarSign className="w-5 h-5" />
                        Transparent Pricing Breakdown | పారదర్శక ధర వివరణ
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <h3 className="font-semibold text-lg mb-4">Cost Distribution | వ్యయ పంపిణీ</h3>
                          {[
                            { label: "Farmer Price", labelTeugu: "రైతు ధర", amount: pricingBreakdownState.farmerPrice, color: "bg-green-500" },
                            { label: "Processing", labelTeugu: "ప్రాసెసింగ్", amount: pricingBreakdownState.processing, color: "bg-blue-500" },
                            { label: "Packaging", labelTeugu: "ప్యాకేజింగ్", amount: pricingBreakdownState.packaging, color: "bg-yellow-500" },
                            { label: "Delivery", labelTeugu: "డెలివరీ", amount: pricingBreakdownState.delivery, color: "bg-purple-500" },
                            { label: "Platform Fee", labelTeugu: "ప్లాట్‌ఫాం రుసుము", amount: pricingBreakdownState.platform, color: "bg-gray-500" },
                          ].map((item, index) => (
                            <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className={`w-4 h-4 rounded ${item.color}`}></div>
                                <div>
                                  <p className="font-medium">{item.label}</p>
                                  <p className="text-sm text-primary">{item.labelTeugu}</p>
                                </div>
                              </div>
                              <p className="font-semibold text-lg">₹{item.amount}</p>
                            </div>
                          ))}
                        </div>
                        <div className="bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg p-6 text-center">
                          <h3 className="text-2xl font-bold text-primary mb-2">Total Price</h3>
                          <p className="text-4xl font-bold text-green-600 mb-4">₹{pricingBreakdownState.total}</p>
                          <div className="space-y-2 text-sm">
                            <p><strong>Farmer Gets:</strong> ₹{pricingBreakdownState.farmerPrice} (62.5%)</p>
                            <p><strong>Processing Costs:</strong> ₹{pricingBreakdownState.processing + pricingBreakdownState.packaging} (18.75%)</p>
                            <p><strong>Delivery & Platform:</strong> ₹{pricingBreakdownState.delivery + pricingBreakdownState.platform} (18.75%)</p>
                          </div>
                          <Badge variant="default" className="mt-4 bg-green-500">
                            💚 Fair Trade Certified
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Video Section */}
                  <AgentVideoSection
                    agentName="FreshLink"
                    agentNameTelugu="ఫ్రెష్‌లింక్"
                    videos={[
                      {
                        title: "Live GPS Tracking System",
                        titleTelugu: "లైవ్ GPS ట్రాకింగ్ సిస్టమ్",
                        duration: "4:20",
                        type: "demo"
                      },
                      {
                        title: "Cold Chain Delivery Process",
                        titleTelugu: "కోల్డ్ చైన్ డెలివరీ ప్రక్రియ",
                        duration: "6:15",
                        type: "tutorial"
                      }
                    ]}
                  />
                </>
              )}

              {activeTab === "products" && (
                <ProductCatalog
                  onAddToCart={addToCart}
                  cartItems={cartItemsMap}
                />
              )}

              {activeTab === "cart" && (
                <ShoppingCartComponent
                  cartItems={cartItems}
                  onUpdateQuantity={updateQuantity}
                  onRemoveItem={removeFromCart}
                  onCheckout={() => {
                    clearCart();
                    setActiveTab("delivery");
                    // Show success message
                  }}
                />
              )}
            </div>

            {/* Sidebar */}
            <div className="col-span-3">
              <AgriAIPilotSidePeek
                agentType="Delivery"
                agentName="FreshLink"
                agentNameTelugu="ఫ్రెష్‌లింక్"
                services={[
                  {
                    title: "Delivery Route Optimization",
                    titleTelugu: "డెలివరీ రూట్ ఆప్టిమైజేషన్",
                    description: "AI-powered delivery route planning and cost optimization",
                    descriptionTelugu: "AI ఆధారిత డెలివరీ రూట్ ప్రణాళిక మరియు వ్యయ ఆప్టిమైజేషన్",
                    duration: "1 hour",
                    price: "₹1,000",
                    icon: Truck,
                    available: true
                  },
                  {
                    title: "Cold Chain Setup",
                    titleTelugu: "కోల్డ్ చైన్ సెటప్",
                    description: "Professional cold chain delivery system setup",
                    descriptionTelugu: "వృత్తిపరమైన కోల్డ్ చైన్ డెలివరీ సిస్టమ్ సెటప్",
                    duration: "3 hours",
                    price: "₹2,500",
                    icon: Thermometer,
                    available: true
                  }
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      <AgriChatAgent />
    </div>
  );
};

export default ConsumerDelivery;