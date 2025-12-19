import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Truck, MapPin, Wrench, User, Phone, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";

interface FleetManagementProps {
  onNavigateBack?: () => void;
}

interface Vehicle {
  id: string;
  type: string;
  typeTeugu: string;
  model: string;
  plateNumber: string;
  driver: string;
  driverPhone: string;
  status: string;
  location: string;
  capacity: string;
  currentLoad: string;
  fuelLevel: number;
  temperature: string;
  mileage: string;
  lastService: string;
  nextService: string;
}

interface FleetStat {
  metric: string;
  value: string | number;
  total?: number;
  percentage?: number;
  trend?: string;
}

interface MaintenanceSchedule {
  vehicleId: string;
  vehicleName: string;
  service: string;
  scheduledDate: string;
  estimatedCost: string;
  priority: string;
}

interface AssignedJobSummary {
  orderId: string;
  jobId: string;
}

const FleetManagement: React.FC<FleetManagementProps> = ({ onNavigateBack: _onNavigateBack }) => {
  const router = useRouter();
  const [selectedVehicle, setSelectedVehicle] = useState("");

  const [vehiclesState, setVehiclesState] = useState<Vehicle[]>([]);
  const [fleetStatsState, setFleetStatsState] = useState<FleetStat[]>([]);
  const [maintenanceScheduleState, setMaintenanceScheduleState] = useState<MaintenanceSchedule[]>([]);
  const [assignedJobsByVehicle, setAssignedJobsByVehicle] = useState<Record<string, AssignedJobSummary[]>>({});
  const [showZonePopup, setShowZonePopup] = useState(false);
  const [zoneInput, setZoneInput] = useState("");
  const [showMaintenancePopup, setShowMaintenancePopup] = useState(false);
  const [nextServiceInput, setNextServiceInput] = useState("");
  const [previousNextServiceDisplay, setPreviousNextServiceDisplay] = useState("");
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ||'http://localhost:8000';

  const fetchAssignedJobsForVehicle = async (vehicleId: string) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/consumer-delivery/fleet/vehicles/${vehicleId}/jobs`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data)) return;
      setAssignedJobsByVehicle((prev) => ({
        ...prev,
        [vehicleId]: data.map((job: any) => ({
          orderId: job.order_id ?? job.orderId,
          jobId: job.job_id ?? job.jobId,
        })),
      }));
    } catch (e) {
      console.warn("Failed to fetch assigned jobs for vehicle", vehicleId, e);
    }
  };

  const openZonePopup = () => {
    const vehicle = vehiclesState.find((v) => v.id === selectedVehicle);
    if (!vehicle) {
      console.warn("No vehicle selected to assign orders.");
      return;
    }
    setZoneInput(vehicle.location || "");
    setShowZonePopup(true);
  };

  const handleAssignOrdersToVehicle = async () => {
    try {
      const vehicle = vehiclesState.find((v) => v.id === selectedVehicle);
      if (!vehicle) {
        console.warn("No vehicle selected to assign orders.");
        return;
      }
      if (!zoneInput || !zoneInput.trim()) {
        setNotification({ type: "error", message: "Please enter a zone to assign orders." });
        return;
      }

      const payload: any = {
        vehicle_id: vehicle.id,
        zone: zoneInput.trim(),
      };

      const res = await fetch(`${API_BASE_URL}/api/consumer-delivery/routes/assign-orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Failed to assign orders to vehicle", errorText);
        setNotification({ type: "error", message: "Failed to assign orders to vehicle. Please check console for details." });
        return;
      }

      const data = await res.json();
      setNotification({
        type: "success",
        message: (data && data.message) || `Orders assigned to vehicle ${vehicle.plateNumber} successfully. You can now run AI Route Optimizer to compute the best route.`,
      });
      if (vehicle.id) {
        // Refresh assigned jobs list for this vehicle from backend
        fetchAssignedJobsForVehicle(vehicle.id);
      }
      setShowZonePopup(false);
    } catch (err) {
      console.error("Error while assigning orders to vehicle", err);
      setNotification({ type: "error", message: "Unexpected error while assigning orders. Please try again." });
    }
  };
  const openMaintenancePopup = () => {
    const vehicle = vehiclesState.find((v) => v.id === selectedVehicle);
    if (!vehicle) {
      console.warn("No vehicle selected to update maintenance schedule.");
      return;
    }
    const existing = vehicle.nextService;
    const isoDate = existing && existing !== "Not scheduled" ? existing.split("T")[0] : "";
    setNextServiceInput(isoDate);
    setPreviousNextServiceDisplay(
      existing && existing !== "Not scheduled" ? isoDate : "Not available"
    );
    setShowMaintenancePopup(true);
  };

  const handleSaveMaintenanceSchedule = async () => {
    try {
      const vehicle = vehiclesState.find((v) => v.id === selectedVehicle);
      if (!vehicle) {
        console.warn("No vehicle selected to update maintenance schedule.");
        return;
      }
      if (!nextServiceInput) {
        setNotification({ type: "error", message: "Please select a next service date." });
        return;
      }

      // Frontend validation: do not allow picking a date earlier than
      // the previously scheduled next-service date (if available).
      if (
        previousNextServiceDisplay &&
        previousNextServiceDisplay !== "Not available" &&
        nextServiceInput < previousNextServiceDisplay
      ) {
        setNotification({ type: "error", message: "Next service date cannot be earlier than the existing scheduled date." });
        return;
      }

      const res = await fetch(
        `${API_BASE_URL}/api/consumer-delivery/fleet/vehicles/${vehicle.id}/maintenance`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ next_service_date: nextServiceInput }),
        }
      );

      if (!res.ok) {
        console.error("Failed to update maintenance schedule", await res.text());
        setNotification({ type: "error", message: "Failed to update maintenance schedule." });
        return;
      }

      setVehiclesState((prev) =>
        prev.map((v) =>
          v.id === vehicle.id
            ? {
                ...v,
                // old next service becomes last service, new input becomes next
                lastService:
                  previousNextServiceDisplay && previousNextServiceDisplay !== "Not available"
                    ? previousNextServiceDisplay
                    : v.lastService,
                nextService: nextServiceInput,
              }
            : v
        )
      );

      setNotification({ type: "success", message: "Maintenance schedule updated successfully." });
      setShowMaintenancePopup(false);
    } catch (err) {
      console.error("Error while updating maintenance schedule", err);
      setNotification({ type: "error", message: "Unexpected error while updating maintenance schedule." });
    }
  };

  useEffect(() => {
    let mounted = true;

    async function tryFetch(url: string): Promise<any | null> {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return await res.json();
      } catch (e) {
        console.warn(`Failed to fetch ${url}:`, e);
        return null;
      }
    }

    (async () => {
      const vs = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/fleet/vehicles`);
      if (mounted && Array.isArray(vs)) {
        setVehiclesState(vs);
        if (vs.length > 0 && !selectedVehicle) {
          setSelectedVehicle(vs[0].id);
        }
      }

      const fs = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/fleet/stats`);
      if (mounted && Array.isArray(fs)) setFleetStatsState(fs);

      const ms = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/fleet/maintenance`);
      if (mounted && Array.isArray(ms)) setMaintenanceScheduleState(ms);
    })();

    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!selectedVehicle) return;
    fetchAssignedJobsForVehicle(selectedVehicle);
  }, [selectedVehicle]);

  const selectedVehicleData = vehiclesState.find(v => v.id === selectedVehicle);
  const assignedJobsForSelected = assignedJobsByVehicle[selectedVehicle] || [];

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
                🚛 Fleet Management | ఫ్లీట్ మేనేజ్‌మెంట్
              </h1>
            </div>
          </div>

          <div className="space-y-6">
            {/* Fleet Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  Fleet Overview | ఫ్లీట్ అవలోకనం
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  {fleetStatsState.map((stat, index) => (
                    <div key={index} className="p-4 bg-green-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{stat.value}</div>
                      <p className="text-sm font-medium">{stat.metric}</p>
                      {stat.trend && (
                        <div className="flex justify-center items-center mt-2">
                          <span className="text-xs font-semibold text-success">
                            {stat.trend}
                          </span>
                        </div>
                      )}
                      {stat.percentage && (
                        <Progress value={stat.percentage} className="mt-2" />
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-8 gap-6">
              {/* Vehicle List */}
              <div className="col-span-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="w-5 h-5" />
                      Vehicle Fleet | వాహన సముదాయం
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {vehiclesState.map((vehicle) => (
                        <Card
                          key={vehicle.id}
                          className={`cursor-pointer transition-all hover:shadow-md ${selectedVehicle === vehicle.id ? 'ring-2 ring-primary border-primary' : 'border-border'
                            }`}
                          onClick={() => setSelectedVehicle(vehicle.id)}
                        >
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h3 className="font-semibold">{vehicle.type}</h3>
                                <p className="text-primary text-sm">{vehicle.typeTeugu}</p>
                                <p className="text-xs text-muted-foreground">{vehicle.plateNumber}</p>
                              </div>
                              <Badge variant={
                                vehicle.status === 'Active' ? 'default' :
                                  vehicle.status === 'Maintenance' ? 'secondary' : 'outline'
                              }>
                                {vehicle.status}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-xs">
                              <div className="flex items-center gap-1">
                                <User className="w-3 h-3" />
                                <span>{vehicle.driver}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                <span>{vehicle.location}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Vehicle Details */}
              <div className="col-span-5">
                {selectedVehicleData && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Truck className="w-5 h-5" />
                        Vehicle Details: {selectedVehicleData.type}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        {/* Basic Info */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <h3 className="font-semibold mb-3">Vehicle Information</h3>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span>Model:</span>
                                <span className="font-medium">{selectedVehicleData.model}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Plate Number:</span>
                                <span className="font-medium">{selectedVehicleData.plateNumber}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Capacity:</span>
                                <span className="font-medium">{selectedVehicleData.capacity}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Mileage:</span>
                                <span className="font-medium">{selectedVehicleData.mileage}</span>
                              </div>
                            </div>
                          </div>
                          <div>
                            <h3 className="font-semibold mb-3">Driver Information</h3>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span>Name:</span>
                                <span className="font-medium">{selectedVehicleData.driver}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Phone:</span>
                                <span className="font-medium">{selectedVehicleData.driverPhone}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Location:</span>
                                <span className="font-medium">{selectedVehicleData.location}</span>
                              </div>
                              <div className="flex flex-col gap-2 mt-2">
                                <Button size="sm" variant="outline" className="w-full">
                                  <Phone className="w-4 h-4 mr-1" />
                                  Contact Driver
                                </Button>
                                <Button
                                  size="sm"
                                  className="w-full agri-button-primary"
                                  type="button"
                                  onClick={openZonePopup}
                                >
                                  Assign Orders to Vehicle
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Status Indicators */}
                        {/* <div className="grid grid-cols-3 gap-4">
                          <div className="p-3 bg-gradient-field rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Fuel className="w-4 h-4" />
                              <span className="text-sm font-medium">
                                {selectedVehicleData.type.includes('Electric') ? 'Battery' : 'Fuel'} Level
                              </span>
                            </div>
                            <Progress value={selectedVehicleData.fuelLevel} className="mb-1" />
                            <p className="text-xs text-muted-foreground">{selectedVehicleData.fuelLevel}%</p>
                          </div>
                          <div className="p-3 bg-gradient-field rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Truck className="w-4 h-4" />
                              <span className="text-sm font-medium">Load Capacity</span>
                            </div>
                            <Progress value={parseInt(selectedVehicleData.currentLoad)} className="mb-1" />
                            <p className="text-xs text-muted-foreground">{selectedVehicleData.currentLoad}</p>
                          </div>
                          <div className="p-3 bg-gradient-field rounded-lg text-center">
                            <div className="text-lg font-bold text-primary">{selectedVehicleData.temperature ? selectedVehicleData.temperature : 'N/A'}</div>
                            <p className="text-xs text-muted-foreground">Temperature</p>
                          </div>
                        </div> */}

                        {/* Maintenance Info */}
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold flex items-center gap-2">
                              <Wrench className="w-4 h-4" />
                              Maintenance Schedule
                            </h3>
                            <Button
                              size="sm"
                              variant="outline"
                              type="button"
                              onClick={openMaintenancePopup}
                            >
                              Update Schedule
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="p-3 border rounded-lg">
                              <span className="text-muted-foreground">Last Service:</span>
                              <p className="font-medium">{selectedVehicleData.lastService}</p>
                            </div>
                            <div className="p-3 border rounded-lg">
                              <span className="text-muted-foreground">Next Service:</span>
                              <p className="font-medium">{selectedVehicleData.nextService}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            {/* Assigned Orders for Selected Vehicle */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  Assigned Orders to {selectedVehicleData?.plateNumber}| కేటాయించిన ఆర్డర్లు
                </CardTitle>
              </CardHeader>
              <CardContent>
                {assignedJobsForSelected.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No assigned orders for this vehicle yet.
                  </p>
                ) : (
                  <div className="space-y-2 text-sm">
                    {assignedJobsForSelected.map((job) => (
                      <div
                        key={job.jobId}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div>
                          <p className="font-semibold">Order: {job.orderId}</p>
                          <p className="text-xs text-muted-foreground">Job ID: {job.jobId}</p>
                        </div>
                        <Badge variant="outline">Assigned</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Maintenance Schedule */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Upcoming Maintenance | రాబోయే మెయింటెనెన్స్
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {maintenanceScheduleState.map((maintenance, index) => (
                    <Card key={index} className="border-l-4 border-l-yellow-500">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold">{maintenance.vehicleName}</h3>
                            <p className="text-muted-foreground text-sm">{maintenance.service}</p>
                            <p className="text-sm mt-1">Scheduled: {maintenance.scheduledDate}</p>
                          </div>
                          <div className="text-right">
                            <Badge variant={
                              maintenance.priority === 'High' ? 'destructive' :
                                maintenance.priority === 'Medium' ? 'secondary' : 'outline'
                            }>
                              {maintenance.priority} Priority
                            </Badge>
                            <p className="text-sm font-medium mt-1">{maintenance.estimatedCost}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <AgriAIPilotSidePeek
        agentType="Fleet Expert"
        agentName="Fleet AI Assistant"
        agentNameTelugu="ఫ్లీట్ AI సహాయకుడు"
      />

      {/* Chat Agent */}
      <AgriChatAgent />

      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
          <Card className={notification.type === "success" ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50"}>
            <CardContent className="py-2 px-4 text-sm flex items-center justify-between gap-4">
              <span className={notification.type === "success" ? "text-green-800" : "text-red-800"}>
                {notification.message}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNotification(null)}
              >
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {showZonePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Assign Orders to Vehicle</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Enter the zone/city to find pending unassigned orders for this vehicle.
                </p>
                <input
                  type="text"
                  value={zoneInput}
                  onChange={(e) => setZoneInput(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                  placeholder="e.g., Hyderabad Central"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowZonePopup(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    className="agri-button-primary"
                    onClick={handleAssignOrdersToVehicle}
                  >
                    Assign Orders
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {showMaintenancePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Update Maintenance Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Last Service Date</p>
                  <p className="text-sm font-medium">
                    {previousNextServiceDisplay || "Not available"}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Select the next service date for this vehicle.
                </p>
                <input
                  type="date"
                  value={nextServiceInput}
                  onChange={(e) => setNextServiceInput(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowMaintenancePopup(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    className="agri-button-primary"
                    onClick={handleSaveMaintenanceSchedule}
                  >
                    Save
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default FleetManagement;