import { useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { ChevronRight, Users, X, Calendar, MapPin, Phone, Mail, Clock, CheckCircle2 } from "lucide-react";
import AgriAIPilot from "../AgriAIPilot";
// import { useAppointedPilot } from "@/contexts/AppointedPilotContext";
import AppointedPilotsGrid from "../AppointedPilotsGrid";

const agriAIPilotExpert = "/agri-aipilot-expert.jpg";
const agriHubFieldWorker = "/agrihub-field-worker.jpg";
const agriWomanExpert = "/agri-aipilot-woman-expert.jpg";

interface ServiceItem {
  title: string;
  titleTelugu: string;
  description: string;
  descriptionTelugu: string;
  duration: string;
  price: string;
  icon: any;
  available: boolean;
}

interface CopilotItem {
  id: string;
  custom_id?: string;
  name: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  photo_url?: string;
  is_verified?: boolean;
  next_available_date?: string | null;
  next_available_time?: string | null;
  available_slots_count?: number;
}

interface AgriAIPilotSidePeekProps {
  agentType: string;
  agentName: string;
  agentNameTelugu: string;
  services?: ServiceItem[];
  copilots?: CopilotItem[];
  onRefreshCopilots?: () => void;
  onViewSlotsAndBook?: (copilot: CopilotItem) => void;
}

const AgriAIPilotSidePeek = ({
  agentType,
  agentName,
  agentNameTelugu,
  services,
  copilots,
  onRefreshCopilots,
  onViewSlotsAndBook
}: AgriAIPilotSidePeekProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasAppointedPilots = false;

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <>
      {/* Minimal Floating Expert Images Trigger */}
      {!isExpanded && (
        <div className="fixed right-4 top-1/2 -translate-y-1/2 z-50">
          <Button
            onClick={toggleExpanded}
            variant="ghost"
            className="p-2 bg-card/90 backdrop-blur-sm border border-border rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group h-auto"
          >
            <div className="flex flex-col gap-1">
              {/* Male Expert */}
              <img 
                src={agriAIPilotExpert} 
                alt="Male Expert"
                className="w-8 h-8 rounded-full object-cover border-2 border-primary/50 shadow-sm transition-transform group-hover:scale-110"
              />
              
              {/* Female Expert */}
              <img 
                src={agriWomanExpert} 
                alt="Female Expert" 
                className="w-8 h-8 rounded-full object-cover border-2 border-secondary/50 shadow-sm transition-transform group-hover:scale-110 -mt-2"
              />
              
              {/* Field Worker */}
              <img 
                src={agriHubFieldWorker} 
                alt="Field Worker"
                className="w-8 h-8 rounded-full object-cover border-2 border-accent/50 shadow-sm transition-transform group-hover:scale-110 -mt-2"
              />
            </div>
          </Button>
        </div>
      )}

      {/* Expanded Full Panel */}
      {isExpanded && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity duration-300"
            onClick={toggleExpanded}
          />
          
          {/* Panel Content */}
          <div className="fixed top-0 right-0 h-full w-[95vw] max-w-[800px] z-50 transform transition-transform duration-500 ease-out">
            <div className="h-full bg-card border-l border-border shadow-2xl flex flex-col">
              {/* Header */}
              <div className="bg-background/98 backdrop-blur-sm border-b border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Users className="w-6 h-6 text-primary" />
                    <div>
                      <h2 className="text-lg font-bold">Agri AIPilot Expert Services</h2>
                      <p className="text-sm text-accent">కృషి ఏఐపైలట్ నిపుణుల సేవలు</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {onRefreshCopilots && (
                      <Button
                        onClick={onRefreshCopilots}
                        variant="outline"
                        size="sm"
                        className="h-9 text-xs"
                      >
                        <Calendar className="w-3 h-3 mr-1" />
                        View Available Copilots
                      </Button>
                    )}

                    <Button
                      onClick={toggleExpanded}
                      variant="ghost"
                      size="sm"
                      className="h-10 w-10 p-0 hover:bg-destructive/10 group"
                    >
                      <X className="w-5 h-5 text-muted-foreground group-hover:text-destructive transition-colors" />
                    </Button>
                  </div>
                </div>
              </div>
              
              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-6">
                  {/* Context Info */}
                  <div className="mb-6 p-4 bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 rounded-lg border border-primary/20">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex -space-x-2">
                        <img src={agriAIPilotExpert} alt="" className="w-8 h-8 rounded-full border-2 border-white shadow-sm" />
                        <img src={agriWomanExpert} alt="" className="w-8 h-8 rounded-full border-2 border-white shadow-sm" />
                        <img src={agriHubFieldWorker} alt="" className="w-8 h-8 rounded-full border-2 border-white shadow-sm" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm">Specialized {agentName} Experts</h3>
                        <p className="text-xs text-accent">{agentNameTelugu} నిపుణులు</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Get personalized guidance from certified agricultural experts specialized in {agentName.toLowerCase()} solutions.
                    </p>
                  </div>
                  
                  {/* Show both Appointed Pilots (if exists) AND all activities */}
                  {hasAppointedPilots && (
                    <div className="mb-6">
                      <AppointedPilotsGrid 
                        pilots={[]}
                        onRemovePilot={(pilotId) => console.log('Removing pilot:', pilotId)}
                      />
                    </div>
                  )}
                  
                  {/* Always show AgriAIPilot activities */}
                  <AgriAIPilot
                    agentType={agentType}
                    agentName={agentName}
                    agentNameTelugu={agentNameTelugu}
                    services={services}
                    isInSidePanel={true}
                  />

                  {/* Optional: AgriCopilot cards for this module, driven by parent state */}
                  {copilots && copilots.length > 0 && (
                    <div className="mt-6">
                      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-600" />
                        Available AgriCopilots
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {copilots.map((copilot) => (
                          <Card key={copilot.id} className="agri-card hover:shadow-md transition-all">
                            <div className="p-4">
                              <div className="flex items-start gap-3 mb-3">
                                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-lg font-bold">
                                  {copilot.name?.charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-semibold text-sm text-gray-800 truncate">{copilot.name}</h4>
                                    {copilot.is_verified && (
                                      <Badge className="bg-green-500 text-[10px] px-1.5 py-0.5 flex items-center gap-1">
                                        <CheckCircle2 className="w-3 h-3" />
                                        Verified
                                      </Badge>
                                    )}
                                  </div>
                                  {copilot.custom_id && (
                                    <p className="text-[11px] text-gray-500 mt-0.5">{copilot.custom_id}</p>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-1.5 mb-3 text-xs text-gray-600">
                                {copilot.city && (
                                  <div className="flex items-center gap-1.5">
                                    <MapPin className="w-3 h-3" />
                                    <span className="truncate">{copilot.city}{copilot.state ? `, ${copilot.state}` : ""}</span>
                                  </div>
                                )}
                                {copilot.phone && (
                                  <div className="flex items-center gap-1.5">
                                    <Phone className="w-3 h-3" />
                                    <span className="truncate">{copilot.phone}</span>
                                  </div>
                                )}
                                {copilot.email && (
                                  <div className="flex items-center gap-1.5">
                                    <Mail className="w-3 h-3" />
                                    <span className="truncate">{copilot.email}</span>
                                  </div>
                                )}
                              </div>

                              {copilot.next_available_date && (
                                <div className="bg-blue-50 rounded-md p-2 mb-3">
                                  <div className="flex items-center gap-1.5 text-[11px] text-blue-800">
                                    <Clock className="w-3 h-3" />
                                    <span className="font-medium">Next Available:</span>
                                  </div>
                                  <p className="text-[11px] text-blue-700 mt-0.5">
                                    {new Date(copilot.next_available_date).toLocaleDateString()} {copilot.next_available_time ? `at ${copilot.next_available_time}` : ""}
                                  </p>
                                  {typeof copilot.available_slots_count === "number" && (
                                    <p className="text-[11px] text-blue-600 mt-0.5">
                                      {copilot.available_slots_count} slots available
                                    </p>
                                  )}
                                </div>
                              )}

                              {onViewSlotsAndBook && (
                                <Button
                                  className="w-full agri-button-primary h-8 text-xs"
                                  onClick={() => onViewSlotsAndBook(copilot)}
                                  disabled={!copilot.next_available_date}
                                >
                                  <Calendar className="w-3 h-3 mr-1" />
                                  View Slots & Book
                                </Button>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Footer */}
              <div className="bg-background/98 backdrop-blur-sm border-t border-border p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Available 24/7 for emergency support</span>
                  <Button
                    onClick={toggleExpanded}
                    variant="outline"
                    size="sm"
                    className="h-8"
                  >
                    <ChevronRight className="w-4 h-4 mr-1" />
                    Close Panel
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default AgriAIPilotSidePeek;