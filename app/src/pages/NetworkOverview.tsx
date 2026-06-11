import { useEffect, useState, useMemo } from "react";
import MapView from "@/components/MapView/MapView";
import Legend from "@/components/MapView/Legend";
import KPICards from "@/components/KPICards";
import LaneDetails from "@/components/LaneDetails";
import ReroutePanel from "@/components/ReroutePanel";
import GenAIDrawer from "@/components/GenAIDrawer";
import { getCenters, getLanes, getIncidents, getCustomers, getAllShipments } from "@/lib/mockApi";
import { Button } from "@/components/ui/button";
import type { Center, Lane, Incident, Customer, Shipment } from "@/types/domain";
import { Sparkles, Filter } from "lucide-react";
import databricksLogo from "@/assets/databricks_logo.svg";

export default function NetworkOverview() {
  const [centers, setCenters] = useState<Center[]>([]);
  const [lanes, setLanes] = useState<Lane[]>([]);
  const [selectedLaneId, setSelectedLaneId] = useState<string | null>(null);
  const [selectedLane, setSelectedLane] = useState<Lane | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [openReroute, setOpenReroute] = useState(false);
  const [openGenAI, setOpenGenAI] = useState(false);
  const [genPayload, setGenPayload] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [allShipments, setAllShipments] = useState<Shipment[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [riskFilter, setRiskFilter] = useState<string>("");

  // Load initial data
  useEffect(() => {
    Promise.all([
      getCenters(), 
      getLanes(), 
      getCustomers(), 
      getAllShipments()
    ]).then(([centersData, lanesData, customersData, shipmentsData]) => {
      setCenters(centersData);
      setLanes(lanesData);
      setCustomers(customersData);
      setAllShipments(shipmentsData);
      setLoading(false);
    });
  }, []);

  // Filter lanes based on selected customer and risk level
  const filteredLanes = useMemo(() => {
    let filtered = lanes;
    
    // Apply customer filter
    if (selectedCustomerId) {
      // Find all lane IDs that have shipments from the selected customer
      const customerLaneIds = new Set(
        allShipments
          .filter(s => s.customerId === selectedCustomerId)
          .map(s => s.laneId)
      );
      filtered = filtered.filter(lane => customerLaneIds.has(lane.id));
    }
    
    // Apply risk filter based on delay minutes (matching map visualization)
    if (riskFilter) {
      filtered = filtered.filter(lane => {
        const delayMinutes = lane.delayMinutes;
        switch (riskFilter) {
          case "low":
            return delayMinutes < 45;
          case "medium":
            return delayMinutes >= 45 && delayMinutes < 90;
          case "high":
            return delayMinutes >= 90;
          default:
            return true;
        }
      });
    }
    
    return filtered;
  }, [lanes, allShipments, selectedCustomerId, riskFilter]);

  // Load incidents when lane is selected
  useEffect(() => {
    if (selectedLaneId) {
      getIncidents(selectedLaneId).then(setIncidents);
      const lane = filteredLanes.find(l => l.id === selectedLaneId);
      setSelectedLane(lane || null);
    } else {
      setIncidents([]);
      setSelectedLane(null);
    }
  }, [selectedLaneId, filteredLanes]);

  const handleLaneClick = (laneId: string) => {
    setSelectedLaneId(laneId);
  };

  const handleGenerateMessage = ({ laneId, strategy, shipments }: any) => {
    const incident = incidents[0];
    const incidentSummary = incident?.cause || "weather-related delay";
    
    // Find the customer(s) with shipments on this lane
    // For demo purposes, pick the first customer with high-priority shipments
    const customerIds = [...new Set(shipments.map((s: any) => s.customerId))];
    const primaryCustomer = customers.find(c => customerIds.includes(c.id));
    
    setGenPayload({
      customerName: primaryCustomer?.name || "Valued Customer",
      laneId,
      strategy,
      incidentSummary,
      shipments,
      customer: primaryCustomer,
      incident,
    });
    setOpenReroute(false);
    setTimeout(() => setOpenGenAI(true), 300);
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <div className="mt-4 text-muted-foreground">Loading network...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-background">
      {/* Header */}
      <div className="border-b px-6 py-3 flex items-center justify-between" style={{ backgroundColor: '#1B3139' }}>
        <div className="flex items-center gap-4 flex-1">
          <img src={databricksLogo} alt="Databricks" className="h-12" />
          <div className="border-l border-white/20 pl-4 ml-2">
            <h1 className="text-xl font-bold text-white">Network Control Center</h1>
            <p className="text-xs text-white/80">Real-time operations monitoring and management</p>
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-white/70" />
            <select 
              value={selectedCustomerId || ""}
              onChange={(e) => {
                setSelectedCustomerId(e.target.value || null);
                setSelectedLaneId(null); // Reset selected lane when filter changes
              }}
              className="bg-white/10 border border-white/20 text-white rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
              style={{ color: 'white' }}
            >
              <option value="" style={{ backgroundColor: '#1B3139', color: 'white' }}>All Customers</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id} style={{ backgroundColor: '#1B3139', color: 'white' }}>
                  {customer.name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            <select 
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value);
                setSelectedLaneId(null); // Reset selected lane when filter changes
              }}
              className="bg-white/10 border border-white/20 text-white rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
              style={{ color: 'white' }}
            >
              <option value="" style={{ backgroundColor: '#1B3139', color: 'white' }}>All Risk Levels</option>
              <option value="low" style={{ backgroundColor: '#1B3139', color: 'white' }}>🟢 On-time (&lt; 45m delay)</option>
              <option value="medium" style={{ backgroundColor: '#1B3139', color: 'white' }}>🟡 Caution (45-90m delay)</option>
              <option value="high" style={{ backgroundColor: '#1B3139', color: 'white' }}>🔴 At-risk (&gt; 90m delay)</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            <span className="text-white/80">Live</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Map Section */}
        <div className="flex-1 relative">
          <MapView
            centers={centers}
            lanes={filteredLanes}
            selectedLaneId={selectedLaneId}
            onLaneClick={handleLaneClick}
          />
          <Legend />
          
          {/* Filter Badges */}
          {(selectedCustomerId || riskFilter) && (
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              {selectedCustomerId && (
                <div className="bg-primary text-primary-foreground px-4 py-2 rounded-lg shadow-lg text-sm font-medium">
                  Customer: {customers.find(c => c.id === selectedCustomerId)?.name}
                </div>
              )}
              {riskFilter && (
                <div 
                  className="px-4 py-2 rounded-lg shadow-lg text-sm font-medium"
                  style={{
                    backgroundColor: riskFilter === "low" 
                      ? "rgb(34, 197, 94)" 
                      : riskFilter === "medium" 
                      ? "rgb(250, 204, 21)" 
                      : "rgb(239, 68, 68)",
                    color: riskFilter === "medium" ? "rgb(0, 0, 0)" : "rgb(255, 255, 255)"
                  }}
                >
                  {riskFilter === "low" ? "🟢 On-time" : riskFilter === "medium" ? "🟡 Caution" : "🔴 At-risk"}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="w-[420px] border-l bg-card/30 backdrop-blur-sm flex flex-col overflow-hidden">
          {/* KPIs at top */}
          <div className="border-b">
            <KPICards lanes={filteredLanes} />
          </div>

          {/* Lane Details or Placeholder */}
          <div className="flex-1 overflow-y-auto p-4">
            {selectedLane ? (
              <div className="space-y-4">
                <LaneDetails lane={selectedLane} incidents={incidents} />
                
                {/* Action Buttons */}
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => setOpenReroute(true)}
                    disabled={incidents.length === 0}
                  >
                    <Sparkles className="mr-2 h-5 w-5" />
                    Reroute Urgent Packages
                  </Button>
                  
                  {incidents.length === 0 && (
                    <p className="text-xs text-center text-muted-foreground">
                      No active incidents on this lane
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-center p-8">
                <div>
                  <div className="text-6xl mb-4 opacity-20">🗺️</div>
                  <h3 className="font-semibold mb-2">Select a Lane</h3>
                  <p className="text-sm text-muted-foreground">
                    Click on any lane (arc) on the map to view details,
                    incidents, and take action
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Panels */}
      {selectedLaneId && (
        <ReroutePanel
          laneId={selectedLaneId}
          open={openReroute}
          onOpenChange={setOpenReroute}
          onGenerateMessage={handleGenerateMessage}
        />
      )}

      <GenAIDrawer
        open={openGenAI}
        onOpenChange={setOpenGenAI}
        payload={genPayload}
      />
    </div>
  );
}

