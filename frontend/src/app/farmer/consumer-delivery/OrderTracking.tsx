import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, MapPin, Package, Truck, Clock, Phone, Navigation } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";

const DeliveryMap = dynamic(() => import("./DeliveryMap"), { ssr: false });

interface OrderTrackingProps {
  onNavigateBack?: () => void;
}

const OrderTracking: React.FC<OrderTrackingProps> = ({ onNavigateBack: _onNavigateBack }) => {
  const router = useRouter();
  const [selectedOrder, setSelectedOrder] = useState("ORD001");
  const [showMap, setShowMap] = useState(false);

  interface Product {
    name: string;
    subtotal: string;
    quantity: string;
    unit: string;
  }

  interface Order {
    id: string;
    customer: string;
    customerTelugu: string;
    phone: string;
    address: string;
    products: Product[];
    orderValue: string;
    status: string;
    progress: number;
    driver: string;
    driverPhone: string;
    vehicle: string;
    estimatedDelivery: string;
    actualDelivery: string | null;
    trackingSteps: {
      step: string;
      time: string;
      status: string;
    }[];
  }

  interface TrackingStat {
    metric: string;
    value: string | number;
    trend: string;
  }

  const [ordersState, setOrdersState] = useState<Order[]>([]);
  const [trackingStatsState, setTrackingStatsState] = useState<TrackingStat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ||'http://localhost:8000';

  useEffect(() => {
    let mounted = true;

    async function fetchData() {
      try {
        setIsLoading(true);
        setError(null);
        
        const [ordersRes, statsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/consumer-delivery/orders/active`),
          fetch(`${API_BASE_URL}/api/consumer-delivery/orders/stats`)
        ]);

        if (!ordersRes.ok) throw new Error(`Failed to fetch orders: ${ordersRes.statusText}`);
        if (!statsRes.ok) throw new Error(`Failed to fetch stats: ${statsRes.statusText}`);

        const [orders, stats] = await Promise.all([
          ordersRes.json(),
          statsRes.json()
        ]);

        if (mounted) {
          setOrdersState(orders);
          setTrackingStatsState(stats);
        }
      } catch (error) {
        if (mounted) {
          setError(error instanceof Error ? error.message : 'An error occurred');
          console.error('Error fetching data:', error);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    fetchData();

    // Refresh data every 30 seconds
    const interval = setInterval(fetchData, 30000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const selectedOrderData = ordersState.find(order => order.id === selectedOrder);

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {/* <AgriAgentsSidebar /> */}

      <div className="ml-0">
        <div className="max-w-7xl mx-auto p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button onClick={() => router.push('/consumer-delivery')} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Consumer Delivery
              </Button>
              <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
                📦 Order Tracking | ఆర్డర్ ట్రాకింగ్
              </h1>
            </div>
            <Button
              className="agri-button-primary flex items-center gap-2"
              type="button"
              onClick={() => setShowMap((prev) => !prev)}
            >
              <Navigation className="w-4 h-4" />
              {showMap ? 'Hide Map View' : 'Live Map View'}
            </Button>
          </div>

          <div className="space-y-6">
            {showMap && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Navigation className="w-5 h-5" />
                    Live Map View
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DeliveryMap orders={ordersState} />
                </CardContent>
              </Card>
            )}

            {/* Tracking Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Live Tracking Dashboard | లైవ్ ట్రాకింగ్ డ్యాష్‌బోర్డ్
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  {isLoading ? (
                    Array(4).fill(0).map((_, index) => (
                      <div key={index} className="p-4 bg-gradient-field rounded-lg text-center animate-pulse">
                        <div className="h-6 bg-gray-200 rounded w-20 mx-auto mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-32 mx-auto"></div>
                      </div>
                    ))
                  ) : error ? (
                    <div className="col-span-4 p-4 bg-red-50 border border-red-200 rounded-lg text-center text-red-600">
                      {error}
                    </div>
                  ) : (
                    trackingStatsState.map((stat, index) => (
                      <div key={index} className="p-4 bg-green-50 rounded-lg text-center">
                        <div className="text-2xl font-bold text-primary">{stat.value}</div>
                        <p className="text-sm font-medium">{stat.metric}</p>
                        <div className="flex justify-center items-center mt-2">
                          <span className={`text-xs font-semibold ${
                            stat.trend.startsWith('+') ? 'text-success' : 'text-warning'
                          }`}>
                            {stat.trend}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-8 gap-6">
              {/* Orders List */}
              <div className="col-span-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Active Orders | చురుకు ఆర్డర్లు
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {isLoading ? (
                        Array(3).fill(0).map((_, index) => (
                          <Card key={index} className="animate-pulse">
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                                  <div className="h-3 bg-gray-200 rounded w-32"></div>
                                </div>
                                <div className="text-right">
                                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 mb-2">
                                <div className="h-2 bg-gray-200 rounded flex-1"></div>
                                <div className="h-3 bg-gray-200 rounded w-8"></div>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      ) : error ? (
                        <Card className="border-red-200">
                          <CardContent className="p-4 text-red-600">
                            {error}
                          </CardContent>
                        </Card>
                      ) : ordersState.length === 0 ? (
                        <Card>
                          <CardContent className="p-4 text-center text-muted-foreground">
                            No active orders found
                          </CardContent>
                        </Card>
                      ) : (
                        ordersState.map((order) => (
                          <Card
                            key={order.id}
                            className={`cursor-pointer transition-all hover:shadow-md ${
                              selectedOrder === order.id ? 'ring-2 ring-primary border-primary' : 'border-border'
                            }`}
                            onClick={() => setSelectedOrder(order.id)}
                          >
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h3 className="font-semibold">{order.id}</h3>
                                  <p className="text-sm">{order.customer}</p>
                                  <p className="text-xs text-primary">{order.customerTelugu}</p>
                                </div>
                                <div className="text-right">
                                  <Badge variant={
                                    order.status === 'Delivered' ? 'default' :
                                    order.status === 'In Transit' ? 'secondary' : 'outline'
                                  }>
                                    {order.status}
                                  </Badge>
                                  <p className="text-sm font-medium mt-1">{order.orderValue}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 mb-2">
                                <Progress value={order.progress} className="flex-1" />
                                <span className="text-xs font-medium">{order.progress}%</span>
                              </div>
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  ETA: {order.estimatedDelivery}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Truck className="w-3 h-3" />
                                  {order.vehicle}
                                </span>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Order Details */}
              <div className="col-span-5">
                {selectedOrderData && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <MapPin className="w-5 h-5" />
                        Order Details: {selectedOrderData.id}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        {/* Customer & Delivery Info */}
                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <h3 className="font-semibold mb-3">Customer Information</h3>
                            <div className="space-y-2 text-sm">
                              <div>
                                <span className="text-muted-foreground">Name:</span>
                                <p className="font-medium">{selectedOrderData.customer}</p>
                                <p className="text-primary text-xs">{selectedOrderData.customerTelugu}</p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Phone:</span>
                                <p className="font-medium">{selectedOrderData.phone}</p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Address:</span>
                                <p className="font-medium">{selectedOrderData.address}</p>
                              </div>
                            </div>
                          </div>
                          <div>
                            <h3 className="font-semibold mb-3">Delivery Information</h3>
                            <div className="space-y-2 text-sm">
                              <div>
                                <span className="text-muted-foreground">Driver:</span>
                                <p className="font-medium">{selectedOrderData.driver}</p>
                                <p className="text-xs">{selectedOrderData.driverPhone}</p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Vehicle:</span>
                                <p className="font-medium">{selectedOrderData.vehicle}</p>
                              </div>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" className="flex-1">
                                  <Phone className="w-4 h-4 mr-1" />
                                  Call Customer
                                </Button>
                                <Button size="sm" variant="outline" className="flex-1">
                                  <Phone className="w-4 h-4 mr-1" />
                                  Call Driver
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Order Products */}
                        <div>
                          <h3 className="font-semibold mb-3">Order Items</h3>
                          <div className="bg-muted/20 p-3 rounded-lg">
                            <ul className="space-y-1 text-sm">
                              {selectedOrderData.products.map((product, index) => (
                                <li key={index} className="flex justify-between">
                                  <span>{product.name}</span>
                                  <span>{`${product.subtotal} (${product.quantity} X ${product.unit})`}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="border-t pt-2 mt-2 font-semibold">
                              Total: {selectedOrderData.orderValue}
                            </div>
                          </div>
                        </div>

                        {/* Tracking Timeline */}
                        <div>
                          <h3 className="font-semibold mb-3">Delivery Timeline</h3>
                          <div className="space-y-3">
                            {selectedOrderData.trackingSteps.map((step, index) => (
                              <div key={index} className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${step.status === 'completed' ? 'bg-green-500' :
                                    step.status === 'current' ? 'bg-blue-500' : 'bg-gray-300'
                                  }`} />
                                <div className="flex-1">
                                  <div className="flex justify-between">
                                    <span className={`font-medium ${step.status === 'current' ? 'text-blue-600' : ''
                                      }`}>
                                      {step.step}
                                    </span>
                                    <span className="text-sm text-muted-foreground">{step.time}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Delivery Status */}
                        <div className="p-4 bg-gradient-field rounded-lg">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">Current Status: {selectedOrderData.status}</p>
                              <p className="text-sm text-muted-foreground">
                                {selectedOrderData.actualDelivery ?
                                  `Delivered at ${selectedOrderData.actualDelivery}` :
                                  `Expected delivery: ${selectedOrderData.estimatedDelivery}`
                                }
                              </p>
                            </div>
                            <div className="text-right">
                              <Progress value={selectedOrderData.progress} className="w-24 mb-1" />
                              <p className="text-xs font-medium">{selectedOrderData.progress}% Complete</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <AgriAIPilotSidePeek
        agentType="Tracking Expert"
        agentName="Tracking AI Assistant"
        agentNameTelugu="ట్రాకింగ్ AI సహాయకుడు"
      />

      {/* Chat Agent */}
      <AgriChatAgent />
    </div>
  );
};

export default OrderTracking;