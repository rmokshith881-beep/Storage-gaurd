'use client';

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Card } from "../ui/card";
import PageHeader from "../PageHeader";
import IrrigationScheduling from "../aquaguide/IrrigationScheduling";
import EquipmentIntegration from "../aquaguide/EquipmentIntegration";
import AlertsReminders from "../aquaguide/AlertsReminders";
import ComplianceLogs from "../aquaguide/ComplianceLogs";
import { CalendarDays, Settings, Bell, ClipboardCheck, Droplets } from "lucide-react";

function AquaGuideContent() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState("scheduling");

  // Handle URL search parameters for tab navigation
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['scheduling', 'equipment', 'alerts', 'compliance'].includes(tab)) {
      setActiveTab(tab);
      console.log(`🔍 AquaGuide page loaded with tab: ${tab}`);
    }
  }, [searchParams]);
  return (
    <div className="flex min-h-screen flex-col gap-8 p-8">
      {/* Page Header */}
      <PageHeader 
        title="AquaGuide - Irrigation Management" 
        titleTelugu="నీటి నిర్వహణ వ్యవస్థ"
      />

      {/* Overview Card */}
      <Card className="p-6 bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-100">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500 text-white rounded-lg">
            <Droplets className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-blue-900">Intelligent Irrigation System</h2>
            <p className="text-blue-600">Optimize water usage with AI-powered scheduling and monitoring</p>
          </div>
        </div>
      </Card>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="scheduling" className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4" />
            <span>Scheduling</span>
          </TabsTrigger>
          <TabsTrigger value="equipment" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            <span>Equipment</span>
          </TabsTrigger>
          <TabsTrigger value="alerts" className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span>Alerts</span>
          </TabsTrigger>
          <TabsTrigger value="compliance" className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4" />
            <span>Compliance</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="scheduling" className="mt-0">
            <IrrigationScheduling />
          </TabsContent>

          <TabsContent value="equipment" className="mt-0">
            <EquipmentIntegration />
          </TabsContent>

          <TabsContent value="alerts" className="mt-0">
            <AlertsReminders />
          </TabsContent>

          <TabsContent value="compliance" className="mt-0">
            <ComplianceLogs />
          </TabsContent>
        </div>
      </Tabs>

      {/* Water Usage Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        <Card className="p-4">
          <h3 className="text-sm font-medium text-muted-foreground">Daily Usage</h3>
          <p className="text-2xl font-bold text-blue-600">2,450 L</p>
          <span className="text-xs text-green-600">↓ 12% vs avg</span>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-medium text-muted-foreground">Efficiency Rate</h3>
          <p className="text-2xl font-bold text-blue-600">94%</p>
          <span className="text-xs text-green-600">↑ 3% this week</span>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-medium text-muted-foreground">Active Zones</h3>
          <p className="text-2xl font-bold text-blue-600">8/12</p>
          <span className="text-xs text-muted-foreground">Zones running</span>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-medium text-muted-foreground">Next Schedule</h3>
          <p className="text-2xl font-bold text-blue-600">2h 15m</p>
          <span className="text-xs text-muted-foreground">Until next cycle</span>
        </Card>
      </div>
    </div>
  );
}

export default function AquaGuidePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-[50vh]">
        <div className="text-muted-foreground">Loading AquaGuide...</div>
      </div>
    }>
      <AquaGuideContent />
    </Suspense>
  );
}