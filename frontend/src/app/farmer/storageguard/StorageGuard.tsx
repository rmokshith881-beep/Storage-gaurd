import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Separator } from "../ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Progress } from "../ui/progress";
import { 
  Wind, Truck, Shield, 
  BarChart3, Clock, CheckCircle, Package2,
  Snowflake, Wheat, MapPin, Users, FileText,
  Camera, Eye, Scan, Gauge,
  Receipt, FileCheck, Smartphone
} from "lucide-react";


import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import AgentVideoSection from "../AgentVideoSection";
import StorageLocationMap from "../storageguard/StorageLocationMap";

const StorageGuard = () => {
  const storageServices = [
    {
      title: "Cold Storage Management",
      titleTelugu: "కోల్డ్ స్టోరేజ్ నిర్వహణ",
      description: "Temperature-controlled storage for fresh produce",
      descriptionTelugu: "తాజా ఉత్పత్తుల కోసం ఉష్ణోగ్రత నియంత్రిత నిల్వ",
      duration: "24/7 monitoring",
      price: "₹5,000/MT",
      icon: Snowflake,
      available: true
    },
    {
      title: "Dry Storage Solutions",
      titleTelugu: "ఆరు నిల్వ పరిష్కారాలు",
      description: "Climate-controlled warehouses for grains",
      descriptionTelugu: "ధాన్యాల కోసం వాతావరణ నియంత్రిత గోదాములు",
      duration: "Long-term",
      price: "₹2,500/MT",
      icon: Wheat,
      available: true
    },
    {
      title: "Transport Logistics",
      titleTelugu: "రవాణా లాజిస్టిక్స్",
      description: "Farm-to-storage transportation",
      descriptionTelugu: "వ్యవసాయ క్షేత్రం నుండి నిల్వ వరకు రవాణా",
      duration: "Same day",
      price: "₹15/km",
      icon: Truck,
      available: true
    },
    {
      title: "Quality Control",
      titleTelugu: "నాణ్యత నియంత్రణ",
      description: "Regular quality inspections and monitoring",
      descriptionTelugu: "క్రమమైన నాణ్యత తనిఖీలు మరియు పర్యవేక్షణ",
      duration: "Daily checks",
      price: "₹500/inspection",
      icon: Shield,
      available: true
    }
  ];
  const storageMetrics = [
    { label: "Cold Storage Capacity", value: "85%", color: "bg-blue-500" },
    { label: "Dry Storage Utilization", value: "72%", color: "bg-green-500" },
    { label: "Temperature Compliance", value: "98%", color: "bg-emerald-500" },
    { label: "Quality Preservation", value: "94%", color: "bg-purple-500" },
  ];

  const storageTypes = [
    {
      title: "Cold Storage",
      temperature: "0-4°C",
      humidity: "85-90%",
      capacity: "500 MT",
      utilization: 85,
      status: "Optimal",
      icon: Snowflake,
      color: "text-blue-600",
      products: ["Fruits", "Vegetables", "Dairy", "Meat"]
    },
    {
      title: "Dry Storage",
      temperature: "15-25°C",
      humidity: "50-60%",
      capacity: "1200 MT",
      utilization: 72,
      status: "Good",
      icon: Wheat,
      color: "text-amber-600",
      products: ["Grains", "Pulses", "Seeds", "Spices"]
    },
    {
      title: "Controlled Atmosphere",
      temperature: "1-3°C",
      humidity: "90-95%",
      capacity: "300 MT",
      utilization: 60,
      status: "Optimal",
      icon: Wind,
      color: "text-green-600",
      products: ["Apples", "Citrus", "Berries", "Leafy Greens"]
    }
  ];

  const recentActivities = [
    { time: "2 hours ago", activity: "Cold storage temperature adjusted", status: "success" },
    { time: "4 hours ago", activity: "Batch #CS-2024-001 quality inspection completed", status: "success" },
    { time: "6 hours ago", activity: "Delivery truck arrived with fresh produce", status: "info" },
    { time: "8 hours ago", activity: "Humidity levels optimized in Godown A", status: "success" },
    { time: "12 hours ago", activity: "Quality alert resolved for storage unit B3", status: "warning" },
  ];

  const cvDetectionData = {
    qualityAnalysis: [
      { product: "Tomatoes", quality: "Grade A", freshness: "95%", defects: "2%", shelfLife: "12 days" },
      { product: "Apples", quality: "Grade B", freshness: "88%", defects: "5%", shelfLife: "45 days" },
      { product: "Wheat", quality: "FAQ", moisture: "11.2%", purity: "98%", protein: "12.5%" }
    ],
    pestDetection: [
      { pest: "Grain Weevil", confidence: 76, location: "Silo B-2", action: "Fumigation scheduled" },
      { pest: "Rodent Activity", confidence: 82, location: "Warehouse C", action: "Pest control deployed" }
    ]
  };

  const iotSensorData = {
    temperature: { current: "4.2°C", range: "2-6°C", status: "optimal" },
    humidity: { current: "87%", range: "85-90%", status: "optimal" },
    co2: { current: "0.03%", range: "0.03-0.05%", status: "optimal" },
    ethylene: { current: "0.8ppm", range: "<1ppm", status: "warning" }
  };

  const vendorServices = [
    {
      category: "Storage Solutions",
      vendors: [
        { name: "ColdChain Pro", service: "Cold Storage", rating: 4.9, price: "₹5,000/MT", availability: "Available", sla: "Immediate" },
        { name: "AgroStore Plus", service: "Dry Storage", rating: 4.7, price: "₹2,500/MT", availability: "Available", sla: "Same day" }
      ]
    },
    {
      category: "Transport & Logistics",
      vendors: [
        { name: "FreshMove Logistics", service: "Cold Transport", rating: 4.8, price: "₹25/km", availability: "Available", sla: "2 hours" },
        { name: "AgriTransport Hub", service: "Dry Cargo", rating: 4.6, price: "₹15/km", availability: "Tomorrow", sla: "Next day" }
      ]
    },
    {
      category: "Quality Control",
      vendors: [
        { name: "QualityFirst Labs", service: "Testing & Certification", rating: 4.9, price: "₹500/test", availability: "Available", sla: "24 hours" },
        { name: "AgriQC Solutions", service: "Inspection Services", rating: 4.5, price: "₹300/inspection", availability: "Available", sla: "Same day" }
      ]
    }
  ];

  const complianceData = [
    { standard: "HACCP", status: "Compliant", validity: "March 2025", score: 98 },
    { standard: "ISO 22000", status: "Compliant", validity: "June 2025", score: 96 },
    { standard: "FSSAI", status: "Compliant", validity: "Dec 2024", score: 94 },
    { standard: "Organic NOP", status: "Pending Renewal", validity: "Feb 2025", score: 92 }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="StorageGuard"
        agentName="StorageGuard"
        agentNameTelugu="స్టోరేజ్ గార్డ్"
        services={storageServices}
      />
      <div className="container mx-auto px-4 py-8 space-y-8">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="overflow-hidden">
            <div className="h-48 overflow-hidden">
              <img 
                src="./cold-storage-warehouse.jpg"
                alt="Cold Storage Warehouse" 
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Snowflake className="h-5 w-5 text-blue-600" />
                Cold Storage Solutions
              </CardTitle>
              <CardDescription>
                Temperature-controlled environments for fresh produce preservation
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-48 overflow-hidden">
              <img 
                src="/dry-storage-godown.jpg" 
                alt="Dry Storage Godown" 
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wheat className="h-5 w-5 text-amber-600" />
                Dry Storage Godowns
              </CardTitle>
              <CardDescription>
                Climate-controlled warehouses for grains and dry commodities
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-48 overflow-hidden">
              <img 
                src="/carriers.jpg"
                alt="Agricultural Carriers" 
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-green-600" />
                Transport & Logistics
              </CardTitle>
              <CardDescription>
                Seamless farm-to-storage transportation solutions
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* AI Computer Vision & IoT Monitoring */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-6 w-6 text-primary" />
              AI Computer Vision & IoT Monitoring
            </CardTitle>
            <CardDescription>Real-time quality analysis and environmental monitoring</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="quality-analysis" className="w-full">
              <TabsList className="grid grid-cols-4 w-full">
                <TabsTrigger value="quality-analysis">Quality Analysis</TabsTrigger>
                <TabsTrigger value="pest-detection">Pest Detection</TabsTrigger>
                <TabsTrigger value="iot-sensors">IoT Sensors</TabsTrigger>
                <TabsTrigger value="vendor-services">Vendor Services</TabsTrigger>
              </TabsList>

              <TabsContent value="quality-analysis" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {cvDetectionData.qualityAnalysis.map((item, index) => (
                    <div key={index} className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Eye className="w-4 h-4 text-primary" />
                        {item.product}
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Quality:</span>
                          <Badge variant="default">{item.quality}</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Freshness:</span>
                          <span className="font-medium">{item.freshness || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Defects:</span>
                          <span className="font-medium">{item.defects || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Shelf Life:</span>
                          <span className="font-medium">{item.shelfLife || `${item.moisture || 'N/A'} moisture`}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button className="agri-button-primary">
                    <Smartphone className="w-4 h-4 mr-2" />
                    Upload Quality Images
                  </Button>
                  <Button variant="outline">
                    <Camera className="w-4 h-4 mr-2" />
                    Schedule Inspection
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="pest-detection" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cvDetectionData.pestDetection.map((pest, index) => (
                    <div key={index} className="p-4 border border-border rounded-lg bg-destructive/10">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold flex items-center gap-2">
                          <Scan className="w-4 h-4 text-destructive" />
                          {pest.pest}
                        </h3>
                        <Badge variant="destructive">{pest.confidence}% confidence</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">Location: {pest.location}</p>
                      <p className="text-sm font-medium text-destructive">{pest.action}</p>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="iot-sensors" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Object.entries(iotSensorData).map(([sensor, data]) => (
                    <div key={sensor} className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
                      <h3 className="font-semibold mb-2 capitalize flex items-center gap-2">
                        <Gauge className="w-4 h-4 text-primary" />
                        {sensor}
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Current:</span>
                          <span className="font-medium">{data.current}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Range:</span>
                          <span className="font-medium">{data.range}</span>
                        </div>
                        <Badge variant={data.status === 'optimal' ? 'default' : 'secondary'} 
                               className={data.status === 'optimal' ? 'bg-success text-success-foreground' : 'bg-warning text-warning-foreground'}>
                          {data.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="vendor-services" className="space-y-4">
                {vendorServices.map((category, index) => (
                  <div key={index} className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
                    <h3 className="font-semibold mb-3">{category.category}</h3>
                    <div className="space-y-3">
                      {category.vendors.map((vendor, vIndex) => (
                        <div key={vIndex} className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                          <div>
                            <p className="font-medium">{vendor.name}</p>
                            <p className="text-sm text-muted-foreground">{vendor.service}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{vendor.price}</p>
                            <p className="text-xs text-muted-foreground">{vendor.rating} ⭐ | SLA: {vendor.sla}</p>
                            <Badge variant={vendor.availability === "Available" ? "default" : "secondary"} className="mt-1">
                              {vendor.availability}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Metrics Dashboard */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Storage Performance Dashboard
            </CardTitle>
            <CardDescription>Real-time monitoring of storage facilities and quality metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {storageMetrics.map((metric, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{metric.label}</span>
                    <span className="font-medium">{metric.value}</span>
                  </div>
                  <Progress 
                    value={parseInt(metric.value)} 
                    className="h-2"
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Storage Facilities */}
        <Tabs defaultValue="facilities" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="facilities">Storage Facilities</TabsTrigger>
            <TabsTrigger value="quality">Quality Control</TabsTrigger>
            <TabsTrigger value="logistics">Transport & Logistics</TabsTrigger>
            <TabsTrigger value="standards">Compliance</TabsTrigger>
            <TabsTrigger value="proof">Proof of Delivery</TabsTrigger>
            <TabsTrigger value="locations">Nearest Locations</TabsTrigger>
          </TabsList>

          <TabsContent value="facilities" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {storageTypes.map((storage, index) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <storage.icon className={`h-5 w-5 ${storage.color}`} />
                      {storage.title}
                    </CardTitle>
                    <Badge variant={storage.status === "Optimal" ? "default" : "secondary"}>
                      {storage.status}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Temperature:</span>
                        <p className="font-medium">{storage.temperature}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Humidity:</span>
                        <p className="font-medium">{storage.humidity}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Capacity:</span>
                        <p className="font-medium">{storage.capacity}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Utilization:</span>
                        <p className="font-medium">{storage.utilization}%</p>
                      </div>
                    </div>
                    <Separator />
                    <div>
                      <span className="text-sm text-muted-foreground">Suitable Products:</span>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {storage.products.map((product, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {product}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Progress value={storage.utilization} className="h-2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="quality" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-green-600" />
                    Quality Assurance Protocol
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm">HACCP Compliance</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm">ISO 22000 Food Safety</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Cold Chain Management</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Pest Control Systems</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Traceability Systems</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-blue-600" />
                    Recent Quality Activities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {recentActivities.map((activity, index) => (
                      <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <div className={`h-2 w-2 rounded-full mt-2 ${
                          activity.status === 'success' ? 'bg-green-500' :
                          activity.status === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                        }`} />
                        <div className="flex-1">
                          <p className="text-sm">{activity.activity}</p>
                          <p className="text-xs text-muted-foreground">{activity.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="logistics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="h-5 w-5 text-green-600" />
                    Transport Fleet
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">15</div>
                    <p className="text-sm text-muted-foreground">Active Vehicles</p>
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Refrigerated Trucks</span>
                      <span className="font-medium">8</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Dry Cargo Trucks</span>
                      <span className="font-medium">5</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Temperature Controlled</span>
                      <span className="font-medium">2</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    Route Optimization
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">24</div>
                    <p className="text-sm text-muted-foreground">Active Routes</p>
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Avg Distance</span>
                      <span className="font-medium">45 km</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Time Efficiency</span>
                      <span className="font-medium">92%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Fuel Savings</span>
                      <span className="font-medium">18%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package2 className="h-5 w-5 text-purple-600" />
                    Tracking & Monitoring
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">99.2%</div>
                    <p className="text-sm text-muted-foreground">Delivery Success</p>
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Real-time Tracking</span>
                      <span className="font-medium">✓ Active</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Temperature Logs</span>
                      <span className="font-medium">✓ Monitored</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Quality Maintained</span>
                      <span className="font-medium">98.5%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="standards" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-green-600" />
                    Compliance Dashboard
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {complianceData.map((item, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
                        <div>
                          <p className="font-medium">{item.standard}</p>
                          <p className="text-sm text-muted-foreground">Valid until: {item.validity}</p>
                        </div>
                        <div className="text-right">
                          <Badge variant={item.status === "Compliant" ? "default" : "secondary"} 
                                 className={item.status === "Compliant" ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}>
                            {item.status}
                          </Badge>
                          <p className="text-sm font-medium mt-1">{item.score}% Score</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600" />
                    Certification Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full agri-button-primary">
                    <FileCheck className="w-4 h-4 mr-2" />
                    Renew Expiring Certificates
                  </Button>
                  <Button className="w-full" variant="outline">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Schedule Audit
                  </Button>
                  <Button className="w-full" variant="outline">
                    <Users className="w-4 h-4 mr-2" />
                    Staff Training
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="proof" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-primary" />
                  Proof of Delivery & Service
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-semibold">Cold Storage Delivery</p>
                        <p className="text-sm text-muted-foreground">ColdChain Pro</p>
                      </div>
                      <Badge className="bg-success text-success-foreground">Completed</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Time: 2024-01-15 09:30 AM</p>
                      <p>Location: 12.9716°N, 77.5946°E</p>
                      <p>Temperature: 2-4°C maintained</p>
                      <p>Photos: Loading, Transport, Unloading</p>
                      <p>Receipt: INV-2024-CS-001</p>
                      <p>Rating: 4.9 ⭐</p>
                    </div>
                  </div>
                  
                  <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-semibold">Quality Inspection</p>
                        <p className="text-sm text-muted-foreground">QualityFirst Labs</p>
                      </div>
                      <Badge className="bg-success text-success-foreground">Completed</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Time: 2024-01-14 2:15 PM</p>
                      <p>Location: Warehouse A, Bay 3</p>
                      <p>Test Results: Grade A certification</p>
                      <p>Report: QC-2024-001.pdf</p>
                      <p>Inspector: Dr. Sharma</p>
                      <p>Rating: 4.8 ⭐</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="locations" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-green-600" />
                    International Certifications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="p-3 rounded-lg border">
                      <div className="font-medium">ISO 22000:2018</div>
                      <p className="text-sm text-muted-foreground">Food Safety Management Systems</p>
                      <Badge className="mt-2" variant="default">Certified</Badge>
                    </div>
                    <div className="p-3 rounded-lg border">
                      <div className="font-medium">HACCP Standards</div>
                      <p className="text-sm text-muted-foreground">Hazard Analysis Critical Control Points</p>
                      <Badge className="mt-2" variant="default">Compliant</Badge>
                    </div>
                    <div className="p-3 rounded-lg border">
                      <div className="font-medium">BRC Global Standards</div>
                      <p className="text-sm text-muted-foreground">Brand Reputation Compliance</p>
                      <Badge className="mt-2" variant="default">Grade A</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-blue-600" />
                    Training & Compliance
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <span className="text-sm">Staff Food Safety Training</span>
                      <Badge variant="default">100% Complete</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <span className="text-sm">Equipment Calibration</span>
                      <Badge variant="default">Up to Date</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <span className="text-sm">Audit Compliance</span>
                      <Badge variant="default">98.5% Score</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <span className="text-sm">Documentation</span>
                      <Badge variant="default">Current</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="locations" className="space-y-6">
            <StorageLocationMap />
          </TabsContent>
        </Tabs>

        <AgentVideoSection
          agentName="StorageGuard"
          agentNameTelugu="నిల్వ రక్షణ"
          videos={[
            {
              title: "Cold Storage Best Practices",
              titleTelugu: "కోల్డ్ స్టోరేజ్ ఉత్తమ పద్ధతులు",
              duration: "10:30",
              type: "tutorial"
            },
            {
              title: "Quality Control Systems",
              titleTelugu: "నాణ్యత నియంత్రణ వ్యవస్థలు",
              duration: "8:45",
              type: "demo"
            },
            {
              title: "Success Story: 95% Quality Retention",
              titleTelugu: "విజయ కథ: 95% నాణ్యత నిలుపుదల",
              duration: "7:20",
              type: "case-study"
            }
          ]}
        />
      </div>
      
    </div>
  );
};

export default StorageGuard;